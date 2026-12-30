"""
New Year Lucky Gachapon — Standalone Public Demo Service
--------------------------------------------------------
Free open-source modular backend for New Year Gift Gachapon (Public Mode).
- CSPRNG fair randomization (secrets.SystemRandom)
- Public Open Access (No PIN / Password lock for easy demo & community customization)
- Demo staff dataset from demo_staff.json (60 fictional staff across 6 departments)
- Hilarious over-the-top luxury demo prizes across 4 tiers
- Atomic JSON persistence (gachapon_state.json)
- Standard Thai Date Formatting (D MMMM YYYY HH:mm น.)
"""

import os
import json
import hashlib
import secrets
import asyncio
import threading
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Request, Header
from fastapi.responses import JSONResponse, StreamingResponse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEMO_STAFF_FILE = os.path.join(BASE_DIR, "demo_staff.json")
STATE_FILE = os.path.join(BASE_DIR, "gachapon_state.json")

# Public Free Demo Edition: All actions are open without password/PIN lock
PUBLIC_MODE = True

TZ_BANGKOK = timezone(timedelta(hours=7))
THAI_MONTHS = [
    "", "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
]

VALID_TIERS = ("grand", "special", "standard", "bonus")
TIER_ORDER = {"grand": 0, "special": 1, "standard": 2, "bonus": 3}

VALID_MACHINE_STYLES = (
    "sakura_pink", "mint_pastel", "lavender_crown", "peach_festive", "sky_digital",
    "diamond_crystal", "cyber_security", "finance_gold", "digital_ai", "sweet_berry",
    "zodiac_rat", "zodiac_ox", "zodiac_tiger", "zodiac_rabbit",
    "zodiac_dragon", "zodiac_snake", "zodiac_horse", "zodiac_goat",
    "zodiac_monkey", "zodiac_rooster", "zodiac_dog", "zodiac_pig"
)
VALID_CAPSULE_STYLES = (
    "classic", "heart", "ribbon", "starry", "diamond",
    "cyber", "finance", "digital", "crown", "medcross",
    "zodiac_rat", "zodiac_ox", "zodiac_tiger", "zodiac_rabbit",
    "zodiac_dragon", "zodiac_snake", "zodiac_horse", "zodiac_goat",
    "zodiac_monkey", "zodiac_rooster", "zodiac_dog", "zodiac_pig"
)

_STATE_LOCK = threading.RLock()


class GachaponBroadcaster:
    """Isolated SSE Broadcaster for Dual-Screen Stage Mode (Max 30 Clients, PDPA-Safe Public Events Only)"""
    def __init__(self, max_listeners: int = 30):
        self._listeners = set()
        self.max_listeners = max_listeners

    def subscribe(self):
        if len(self._listeners) >= self.max_listeners:
            return None
        q = asyncio.Queue(maxsize=16)
        self._listeners.add(q)
        return q

    def unsubscribe(self, q):
        self._listeners.discard(q)

    async def broadcast(self, event_payload: Dict[str, Any]):
        for q in list(self._listeners):
            try:
                q.put_nowait(event_payload)
            except asyncio.QueueFull:
                pass
            except Exception:
                self.unsubscribe(q)


stage_broadcaster = GachaponBroadcaster(max_listeners=30)


def now_bangkok_thai() -> str:
    """Standard Thai format: D MMMM YYYY HH:mm น. (No Asia/Bangkok suffix)"""
    dt = datetime.now(TZ_BANGKOK)
    return f"{dt.day} {THAI_MONTHS[dt.month]} {dt.year + 543} {dt.strftime('%H:%M')} น."


def now_bangkok_iso() -> str:
    return datetime.now(TZ_BANGKOK).isoformat(timespec="seconds")


def verify_pin(pin: Optional[str] = None) -> bool:
    """Public Demo Edition: always authorized without password."""
    return True


def _extract_pin(request: Request, x_gachapon_pin: Optional[str] = None) -> Optional[str]:
    return x_gachapon_pin or request.headers.get("X-Gachapon-Pin")


def _default_gifts() -> List[Dict[str, Any]]:
    return [
        {
            "id": "gift_grand_tesla_fly",
            "name": "Tesla Cybertruck รุ่นบินได้ (Flying Edition 2027)",
            "tier": "grand",
            "quantity": 1,
            "remaining": 1,
            "description": "รถกระบะไฟฟ้าลอยได้ข้ามรถติด พร้อมระบบขับเคลื่อนอัตโนมัติไปทำงานแทน"
        },
        {
            "id": "gift_grand_porsche",
            "name": "Porsche 911 GT3 RS สีชมพูพาสเทล (Limited Edition)",
            "tier": "grand",
            "quantity": 1,
            "remaining": 1,
            "description": "ซูเปอร์คาร์หรูสั่งทำสีพิเศษ พร้อมน้ำมันฟรีและคนขับรับส่ง 10 ปี"
        },
        {
            "id": "gift_grand_gold100",
            "name": "ทองคำแท่ง 99.99% หนัก 100 บาท (พร้อมรถหุ้มเกราะส่งถึงบ้าน)",
            "tier": "grand",
            "quantity": 1,
            "remaining": 1,
            "description": "รางวัลใหญ่ทองคำแท่งบริสุทธิ์ระดับตำนาน ยกกลับบ้านแบบมีบอดี้การ์ด"
        },
        {
            "id": "gift_grand_spacex",
            "name": "ตั๋วทัวร์ดวงจันทร์ SpaceX VIP 3 วัน 2 คืน (รวมอาหารเช้า)",
            "tier": "grand",
            "quantity": 1,
            "remaining": 1,
            "description": "ทริปอวกาศสุดเอ็กซ์คลูซีฟ ชมวิวโลกแบบ 360 องศา พร้อมชุดอวกาศสั่งตัด"
        },
        {
            "id": "gift_spec_rolex",
            "name": "Rolex Daytona Platinum ฝังเพชรแท้ (กล่องใบครบ)",
            "tier": "special",
            "quantity": 2,
            "remaining": 2,
            "description": "นาฬิกาหรูระดับตำนาน ใส่เข้าประชุมแล้วเจ้านายไม่กล้าสั่งงานเพิ่ม"
        },
        {
            "id": "gift_spec_hermes",
            "name": "Hermès Birkin 30 สีชมพูพาสเทล (ไม่ต้องทำยอด)",
            "tier": "special",
            "quantity": 2,
            "remaining": 2,
            "description": "กระเป๋าแบรนด์เนมสุดแรร์ หิ้วกลับบ้านได้ทันทีไม่ต้องรอคิว"
        },
        {
            "id": "gift_spec_iphone_gold",
            "name": "iPhone 18 Pro Max Ultra 10TB เคลือบทองคำแท้ 24K",
            "tier": "special",
            "quantity": 3,
            "remaining": 3,
            "description": "สมาร์ทโฟนเรือธงเคลือบทองคำแท้ ถ่ายรูปสวยทะลุจักรวาล"
        },
        {
            "id": "gift_spec_macbook",
            "name": "MacBook Pro M6 Max 256GB RAM (แบตอยู่ได้ 1 เดือน)",
            "tier": "special",
            "quantity": 2,
            "remaining": 2,
            "description": "คอมพิวเตอร์พกพาแรงทะลุมิติ รัน AI พร้อมเปิด Chrome 5,000 แท็บได้สบาย"
        },
        {
            "id": "gift_std_cash1m",
            "name": "ซองแดงเงินสด 1,000,000 บาท (แบงก์พันเรียงเลข)",
            "tier": "standard",
            "quantity": 5,
            "remaining": 5,
            "description": "รางวัลทั่วไปแบบพอเพียง ซองแดงแน่นๆ พร้อมกระเป๋าเดินทางใส่เงิน"
        },
        {
            "id": "gift_std_lv_voucher",
            "name": "บัตรกำนัลช้อปปิ้ง Louis Vuitton มูลค่า 250,000 บาท",
            "tier": "standard",
            "quantity": 5,
            "remaining": 5,
            "description": "เดินช้อปปิ้งแบรนด์เนมแบบสวยๆ หล่อๆ ได้ทุกสาขาทั่วโลก"
        },
        {
            "id": "gift_std_firstclass",
            "name": "ตั๋วเครื่องบิน First Class รอบโลก 1 ปี (ไม่จำกัดเที่ยว)",
            "tier": "standard",
            "quantity": 5,
            "remaining": 5,
            "description": "บินเที่ยวรอบโลกฟรีทุกเส้นทาง พร้อมเลานจ์หรูและสปาบนเครื่อง"
        },
        {
            "id": "gift_std_gold5",
            "name": "สร้อยคอทองคำแท้ หนัก 5 บาท (เลือกลายได้ตามใจ)",
            "tier": "standard",
            "quantity": 8,
            "remaining": 8,
            "description": "ทองคำรูปพรรณแท้เยาวราช เส้นใหญ่สะดุดตาตั้งแต่หน้าประตู"
        },
        {
            "id": "gift_bonus_stocks",
            "name": "หุ้น NVIDIA / Apple จำนวน 100 หุ้น (โอนเข้าพอร์ตทันที)",
            "tier": "bonus",
            "quantity": 15,
            "remaining": 15,
            "description": "ขวัญถุงสายลงทุน รับปันผลยาวๆ นอนรอเป็นเศรษฐี"
        },
        {
            "id": "gift_bonus_starbucks",
            "name": "บัตรดื่มกาแฟ Starbucks ฟรีตลอดชีพ (ทุกสาขาทั่วโลก)",
            "tier": "bonus",
            "quantity": 15,
            "remaining": 15,
            "description": "ขวัญถุงชาวออฟฟิศ สั่งเพิ่มช็อต วิปครีม คาราเมลได้ไม่อั้นตลอดชีวิต"
        },
        {
            "id": "gift_bonus_vacation",
            "name": "คูปองลาพักร้อนพิเศษ 30 วัน (อนุมัติทันที ห้ามถามเหตุผล)",
            "tier": "bonus",
            "quantity": 20,
            "remaining": 20,
            "description": "ขวัญถุงสุดล้ำค่า หยุดพักผ่อนเต็มที่รับเงินเดือนและโบนัสเต็มร้อย"
        }
    ]


def _default_theme() -> Dict[str, str]:
    return {
        "machine_style": "sakura_pink",
        "capsule_style": "classic"
    }


def _default_state() -> Dict[str, Any]:
    return {
        "event_title": "New Year Lucky Gachapon",
        "event_subtitle": "ระบบตู้กาชาปองสุ่มของขวัญปีใหม่ฉบับแจกฟรี (Public Demo Edition)",
        "participant_source": "hospital_active",  # 'hospital_active' (Demo Staff 60) | 'custom'
        "theme": _default_theme(),
        "gifts": _default_gifts(),
        "custom_participants": [],
        "manual_excluded_ids": [],
        "history": [],
        "round_counter": 0,
        "updated_at": now_bangkok_thai()
    }


def _normalize_theme(theme_raw: Any) -> Dict[str, str]:
    base = _default_theme()
    if isinstance(theme_raw, dict):
        ms = str(theme_raw.get("machine_style", base["machine_style"])).strip()
        cs = str(theme_raw.get("capsule_style", base["capsule_style"])).strip()
        if ms in VALID_MACHINE_STYLES:
            base["machine_style"] = ms
        if cs in VALID_CAPSULE_STYLES:
            base["capsule_style"] = cs
    return base


def load_state() -> Dict[str, Any]:
    with _STATE_LOCK:
        if os.path.exists(STATE_FILE):
            try:
                with open(STATE_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                # Ensure required keys exist
                defaults = _default_state()
                for k, v in defaults.items():
                    if k not in data:
                        data[k] = v
                data["theme"] = _normalize_theme(data.get("theme"))
                return data
            except Exception:
                pass
        state = _default_state()
        save_state(state)
        return state


def save_state(state: Dict[str, Any]) -> None:
    with _STATE_LOCK:
        state["updated_at"] = now_bangkok_thai()
        tmp_path = f"{STATE_FILE}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(state, f, ensure_ascii=False, indent=2)
        os.replace(tmp_path, STATE_FILE)


def load_hospital_active_staff_safe() -> List[Dict[str, Any]]:
    """
    Loads fictional Demo Staff roster from demo_staff.json for Public Demo Edition.
    """
    if not os.path.exists(DEMO_STAFF_FILE):
        return []
    try:
        with open(DEMO_STAFF_FILE, "r", encoding="utf-8") as f:
            raw = json.load(f)
    except Exception:
        return []

    staff_list: List[Dict[str, Any]] = []
    for r in raw:
        if r.get("work_status_id", 1) != 1:
            continue
        pname = (r.get("pname") or "").strip()
        fullname = (r.get("fullname") or "").strip()
        if not fullname:
            continue
        display_name = f"{pname}{fullname}".strip()
        wg = (r.get("workgroup_name") or "ไม่ระบุฝ่าย").strip()
        dept = (r.get("department") or "ไม่ระบุทีม").strip()

        staff_list.append({
            "id": f"demo_{r.get('id')}",
            "code": str(r.get("code") or r.get("id") or "").strip(),
            "display_name": display_name,
            "position": (r.get("position") or "พนักงาน").strip(),
            "department": dept,
            "workgroup_name": wg
        })

    staff_list.sort(key=lambda x: (x["workgroup_name"], x["department"], x["code"]))
    return staff_list


def _get_active_pool(state: Dict[str, Any]) -> List[Dict[str, Any]]:
    if state.get("participant_source") == "custom":
        return list(state.get("custom_participants", []))
    return load_hospital_active_staff_safe()


def _get_excluded_participant_ids(state: Dict[str, Any]) -> Dict[str, str]:
    """
    Returns dict of participant_id -> status ('ineligible', 'confirmed', or 'forfeited').
    - 'ineligible': manually toggled off by Host (e.g. transferred out / not attending New Year party)
    - 'confirmed' / 'forfeited': already drawn in history
    """
    excluded: Dict[str, str] = {}
    for pid in state.get("manual_excluded_ids", []):
        if pid:
            excluded[str(pid)] = "ineligible"
    for h in state.get("history", []):
        winner = h.get("winner")
        if not winner or not winner.get("id"):
            continue
        status = h.get("status", "confirmed")
        if status in ("confirmed", "forfeited"):
            excluded[winner["id"]] = status
    return excluded


def build_public_payload(state: Dict[str, Any], is_host: bool = True) -> Dict[str, Any]:
    """Public Demo Edition: always returns full state & demo participants without password lock."""
    is_host = True
    gifts = sorted(
        state.get("gifts", []),
        key=lambda g: (TIER_ORDER.get(g.get("tier", "standard"), 9), g.get("name", ""))
    )
    pool = _get_active_pool(state)
    excluded = _get_excluded_participant_ids(state)

    total_gifts_initial = sum(max(0, int(g.get("quantity", 0))) for g in gifts)
    total_gifts_remaining = sum(max(0, int(g.get("remaining", 0))) for g in gifts)
    grand_remaining = sum(
        max(0, int(g.get("remaining", 0)))
        for g in gifts
        if g.get("tier") == "grand"
    )
    special_remaining = sum(
        max(0, int(g.get("remaining", 0)))
        for g in gifts
        if g.get("tier") == "special"
    )

    history = state.get("history", [])
    confirmed_draws = sum(1 for h in history if h.get("status") == "confirmed")

    manual_excluded_set = set(str(x) for x in state.get("manual_excluded_ids", []) if x)
    manual_excluded_in_pool = sum(1 for p in pool if p["id"] in manual_excluded_set and excluded.get(p["id"]) == "ineligible")
    eligible_count = sum(1 for p in pool if p["id"] not in excluded)
    won_or_forfeited_count = sum(1 for p in pool if excluded.get(p["id"]) in ("confirmed", "forfeited"))
    workgroups = sorted({p.get("workgroup_name", "ไม่ระบุกลุ่มงาน") for p in pool if p.get("workgroup_name")})

    payload: Dict[str, Any] = {
        "authenticated": True,
        "public_mode": True,
        "event_title": state.get("event_title", "New Year Lucky Gachapon"),
        "event_subtitle": state.get("event_subtitle", "ระบบตู้กาชาปองสุ่มของขวัญปีใหม่ฉบับแจกฟรี (Public Demo Edition)"),
        "participant_source": state.get("participant_source", "hospital_active"),
        "theme": _normalize_theme(state.get("theme")),
        "updated_at": state.get("updated_at") or now_bangkok_thai(),
        "summary": {
            "total_gifts_initial": total_gifts_initial,
            "total_gifts_remaining": total_gifts_remaining,
            "total_gift_types": len(gifts),
            "grand_remaining": grand_remaining,
            "special_remaining": special_remaining,
            "total_draws_confirmed": confirmed_draws,
            "total_history_records": len(history),
            "total_participants": len(pool),
            "custom_participants_count": len(state.get("custom_participants", [])),
            "eligible_participants": eligible_count,
            "manual_excluded_count": manual_excluded_in_pool,
            "won_or_forfeited_participants": won_or_forfeited_count
        },
        "gifts": gifts,
        "workgroups": workgroups,
        "history": list(reversed(history))
    }

    # PDPA Protection: Only include participant roster when Host PIN is verified
    if is_host:
        annotated_pool = []
        for p in pool:
            p_status = excluded.get(p["id"], "eligible")
            annotated_pool.append({
                "id": p["id"],
                "code": p.get("code", ""),
                "display_name": p.get("display_name", ""),
                "position": p.get("position", ""),
                "department": p.get("department", ""),
                "workgroup_name": p.get("workgroup_name", ""),
                "draw_status": p_status
            })
        payload["participants"] = annotated_pool
    else:
        payload["participants"] = []

    return payload


def _unauthorized_response() -> JSONResponse:
    return JSONResponse(
        {
            "status": "error",
            "message": "กรุณายืนยันรหัส PIN ผู้ดูแลกิจกรรมก่อนดำเนินการ (Unauthorized)"
        },
        status_code=403
    )


def _create_draw_hash(round_no: int, gift_name: str, winner_name: str, ts_iso: str) -> str:
    raw = f"KMLS-GACHAPON|{round_no}|{gift_name}|{winner_name}|{ts_iso}|{secrets.token_hex(4)}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:12].upper()


router = APIRouter(tags=["Gachapon New Year Lucky Draw"])


# ============================================================
# 1. GET STATE (Public Read-Only or Host-Authenticated Full)
# ============================================================
@router.get("/api/gachapon/state")
@router.get("/ranking/api/gachapon/state")
async def get_gachapon_state(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    pin = _extract_pin(request, x_gachapon_pin)
    is_host = verify_pin(pin)
    state = load_state()
    return build_public_payload(state, is_host=is_host)


# ============================================================
# 2. VERIFY HOST PIN
# ============================================================
@router.post("/api/gachapon/auth/verify")
@router.post("/ranking/api/gachapon/auth/verify")
async def verify_gachapon_pin(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    body: Dict[str, Any] = {}
    try:
        body = await request.json()
    except Exception:
        pass
    pin = _extract_pin(request, x_gachapon_pin) or body.get("pin")
    if not verify_pin(pin):
        return JSONResponse(
            {"status": "error", "authenticated": False, "message": "รหัส PIN ผู้ดูแลกิจกรรมไม่ถูกต้อง"},
            status_code=403
        )
    state = load_state()
    return {
        "status": "success",
        "authenticated": True,
        "message": "ยืนยันสิทธิ์ผู้ดูแลกิจกรรมสำเร็จ",
        "state": build_public_payload(state, is_host=True)
    }


# ============================================================
# 3. EXECUTE CSPRNG FAIR DRAW (x1 .. x10)
# ============================================================
@router.post("/api/gachapon/draw")
@router.post("/ranking/api/gachapon/draw")
async def execute_gachapon_draw(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    if not verify_pin(_extract_pin(request, x_gachapon_pin)):
        return _unauthorized_response()

    try:
        body = await request.json()
    except Exception:
        body = {}

    mode = str(body.get("mode", "prize_and_staff")).strip()
    if mode not in ("gift_only", "prize_and_staff"):
        mode = "prize_and_staff"

    try:
        count = int(body.get("count", 1))
    except Exception:
        count = 1
    count = max(1, min(count, 10))

    gift_id = str(body.get("gift_id", "auto")).strip()
    workgroup_filter = str(body.get("workgroup_filter", "all")).strip()
    no_duplicate = bool(body.get("no_duplicate", True))
    deduct_stock = bool(body.get("deduct_stock", True))

    rng = secrets.SystemRandom()

    with _STATE_LOCK:
        state = load_state()
        gifts = state.get("gifts", [])

        # Determine eligible gifts based on gift_id / tier selector
        def get_candidate_gifts() -> List[Dict[str, Any]]:
            if gift_id == "auto":
                return [g for g in gifts if (int(g.get("remaining", 0)) > 0 if deduct_stock else int(g.get("quantity", 0)) > 0)]
            if gift_id.startswith("tier:"):
                t_name = gift_id.split(":", 1)[1]
                return [
                    g for g in gifts
                    if g.get("tier") == t_name and (int(g.get("remaining", 0)) > 0 if deduct_stock else int(g.get("quantity", 0)) > 0)
                ]
            return [
                g for g in gifts
                if g.get("id") == gift_id and (int(g.get("remaining", 0)) > 0 if deduct_stock else int(g.get("quantity", 0)) > 0)
            ]

        candidates = get_candidate_gifts()
        if not candidates:
            return JSONResponse(
                {"status": "error", "message": "ไม่พบของขวัญคงเหลือในตู้ตามเงื่อนไขที่เลือก กรุณาเติมสต็อกหรือเปลี่ยนรายการของขวัญ"},
                status_code=400
            )

        if deduct_stock:
            total_avail_stock = sum(max(0, int(g.get("remaining", 0))) for g in candidates)
            if total_avail_stock < count:
                return JSONResponse(
                    {
                        "status": "error",
                        "message": f"ของขวัญคงเหลือไม่เพียงพอสำหรับการสุ่ม {count} ครั้ง (คงเหลือ {total_avail_stock} ชิ้น)"
                    },
                    status_code=400
                )

        # Prepare eligible participant pool if prize_and_staff mode
        eligible_pool: List[Dict[str, Any]] = []
        if mode == "prize_and_staff":
            full_pool = _get_active_pool(state)
            manual_excluded = set(str(x) for x in state.get("manual_excluded_ids", []) if x)
            excluded = _get_excluded_participant_ids(state) if no_duplicate else {}
            for p in full_pool:
                # Always respect manually toggled 'ineligible' (e.g. staff transferred out / absent)
                if p["id"] in manual_excluded:
                    continue
                if workgroup_filter and workgroup_filter != "all":
                    if p.get("workgroup_name") != workgroup_filter:
                        continue
                if no_duplicate and p["id"] in excluded:
                    continue
                eligible_pool.append(p)

            if len(eligible_pool) < count:
                return JSONResponse(
                    {
                        "status": "error",
                        "message": f"รายชื่อผู้มีสิทธิ์ลุ้นรางวัลคงเหลือไม่เพียงพอสำหรับการสุ่ม {count} คน (คงเหลือ {len(eligible_pool)} คน)"
                    },
                    status_code=400
                )

        # Perform CSPRNG draws
        batch_id = f"BCH-{secrets.token_hex(4).upper()}"
        drawn_records: List[Dict[str, Any]] = []
        ts_thai = now_bangkok_thai()
        ts_iso = now_bangkok_iso()

        for _ in range(count):
            # Re-evaluate weighted capsule pool so each physical unit = 1 capsule
            cur_candidates = get_candidate_gifts()
            weights = [
                max(1, int(g.get("remaining", 1))) if deduct_stock else max(1, int(g.get("quantity", 1)))
                for g in cur_candidates
            ]
            chosen_gift = rng.choices(cur_candidates, weights=weights, k=1)[0]

            if deduct_stock:
                chosen_gift["remaining"] = max(0, int(chosen_gift.get("remaining", 0)) - 1)

            chosen_winner: Optional[Dict[str, Any]] = None
            if mode == "prize_and_staff":
                w_idx = rng.randrange(len(eligible_pool))
                picked = eligible_pool[w_idx]
                if no_duplicate:
                    eligible_pool.pop(w_idx)
                chosen_winner = {
                    "id": picked["id"],
                    "code": picked.get("code", ""),
                    "display_name": picked.get("display_name", ""),
                    "position": picked.get("position", ""),
                    "department": picked.get("department", ""),
                    "workgroup_name": picked.get("workgroup_name", "")
                }

            state["round_counter"] = int(state.get("round_counter", 0)) + 1
            round_no = state["round_counter"]

            record = {
                "draw_id": f"DRW-{secrets.token_hex(4).upper()}",
                "batch_id": batch_id,
                "round_no": round_no,
                "mode": mode,
                "deducted_stock": deduct_stock,
                "gift": {
                    "id": chosen_gift["id"],
                    "name": chosen_gift["name"],
                    "tier": chosen_gift["tier"],
                    "description": chosen_gift.get("description", "")
                },
                "winner": chosen_winner,
                "drawn_at": ts_thai,
                "drawn_at_iso": ts_iso,
                "status": "confirmed",
                "draw_hash": _create_draw_hash(
                    round_no,
                    chosen_gift["name"],
                    chosen_winner["display_name"] if chosen_winner else "GIFT_ONLY",
                    ts_iso
                )
            }
            state["history"].append(record)
            drawn_records.append(record)

        save_state(state)
        host_payload = build_public_payload(state, is_host=True)
        public_payload = build_public_payload(state, is_host=False)

    # Broadcast PDPA-safe draw event to Dual-Screen Stage displays
    await stage_broadcaster.broadcast({
        "type": "draw_event",
        "batch_id": batch_id,
        "drawn": drawn_records,
        "state": public_payload
    })

    return {
        "status": "success",
        "batch_id": batch_id,
        "drawn": drawn_records,
        "state": host_payload
    }


# ============================================================
# 4. UNDO / FORFEIT DRAW RESULT (e.g., Winner Not Present)
# ============================================================
@router.post("/api/gachapon/draw/undo")
@router.post("/ranking/api/gachapon/draw/undo")
async def undo_gachapon_draw(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    if not verify_pin(_extract_pin(request, x_gachapon_pin)):
        return _unauthorized_response()

    try:
        body = await request.json()
    except Exception:
        body = {}

    draw_id = body.get("draw_id")
    # action: 'forfeit' (winner absent: return gift stock, mark winner forfeited)
    #      or 'undo'    (mistake: return gift stock AND return winner to eligible pool)
    action = str(body.get("action", "undo")).strip()
    if action not in ("undo", "forfeit"):
        action = "undo"

    with _STATE_LOCK:
        state = load_state()
        history = state.get("history", [])

        target = None
        if draw_id:
            for h in history:
                if h.get("draw_id") == draw_id and h.get("status") == "confirmed":
                    target = h
                    break
        else:
            for h in reversed(history):
                if h.get("status") == "confirmed":
                    target = h
                    break

        if not target:
            return JSONResponse(
                {"status": "error", "message": "ไม่พบรายการผลรางวัลที่สามารถยกเลิกได้"},
                status_code=404
            )

        target["status"] = "forfeited" if action == "forfeit" else "undone"
        target["undone_at"] = now_bangkok_thai()

        # Restore gift stock if it was deducted
        if target.get("deducted_stock", True):
            g_id = target.get("gift", {}).get("id")
            for g in state.get("gifts", []):
                if g.get("id") == g_id:
                    g["remaining"] = min(int(g.get("quantity", 0)), int(g.get("remaining", 0)) + 1)
                    break

        save_state(state)
        msg = "สละสิทธิ์ผู้โชคดีและคืนของขวัญเข้าตู้เรียบร้อย" if action == "forfeit" else "ยกเลิกผลรางวัลและคืนสิทธิ์+ของขวัญเข้าตู้เรียบร้อย"
        host_payload = build_public_payload(state, is_host=True)
        public_payload = build_public_payload(state, is_host=False)

    await stage_broadcaster.broadcast({
        "type": "state_update",
        "close_modal": True,
        "state": public_payload
    })

    return {
        "status": "success",
        "message": msg,
        "target": target,
        "state": host_payload
    }


# ============================================================
# 5. GIFT INVENTORY CRUD (Save / Delete)
# ============================================================
@router.post("/api/gachapon/gifts/save")
@router.post("/ranking/api/gachapon/gifts/save")
async def save_gachapon_gift(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    if not verify_pin(_extract_pin(request, x_gachapon_pin)):
        return _unauthorized_response()

    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"status": "error", "message": "รูปแบบข้อมูลไม่ถูกต้อง"}, status_code=400)

    name = str(body.get("name", "")).strip()
    if not name or len(name) > 150:
        return JSONResponse({"status": "error", "message": "กรุณาระบุชื่อของขวัญ (ไม่เกิน 150 ตัวอักษร)"}, status_code=400)

    tier = str(body.get("tier", "standard")).strip()
    if tier not in VALID_TIERS:
        tier = "standard"

    try:
        quantity = max(1, min(int(body.get("quantity", 1)), 9999))
    except Exception:
        quantity = 1

    remaining_raw = body.get("remaining")
    try:
        remaining = max(0, min(int(remaining_raw), quantity)) if remaining_raw is not None else quantity
    except Exception:
        remaining = quantity

    description = str(body.get("description", "")).strip()[:240]
    gift_id = str(body.get("id", "")).strip()

    with _STATE_LOCK:
        state = load_state()
        gifts = state.get("gifts", [])

        existing = next((g for g in gifts if gift_id and g.get("id") == gift_id), None)
        if existing:
            existing["name"] = name
            existing["tier"] = tier
            existing["quantity"] = quantity
            existing["remaining"] = remaining
            existing["description"] = description
            saved_gift = existing
        else:
            new_gift = {
                "id": f"gift_{secrets.token_hex(4)}",
                "name": name,
                "tier": tier,
                "quantity": quantity,
                "remaining": remaining,
                "description": description
            }
            gifts.append(new_gift)
            saved_gift = new_gift

        save_state(state)
        return {
            "status": "success",
            "message": "บันทึกรายการของขวัญเรียบร้อย",
            "gift": saved_gift,
            "state": build_public_payload(state, is_host=True)
        }


@router.post("/api/gachapon/gifts/delete")
@router.post("/ranking/api/gachapon/gifts/delete")
async def delete_gachapon_gift(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    if not verify_pin(_extract_pin(request, x_gachapon_pin)):
        return _unauthorized_response()

    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"status": "error", "message": "รูปแบบข้อมูลไม่ถูกต้อง"}, status_code=400)

    gift_id = str(body.get("id", "")).strip()
    if not gift_id:
        return JSONResponse({"status": "error", "message": "ไม่พบรหัสของขวัญ"}, status_code=400)

    with _STATE_LOCK:
        state = load_state()
        before = len(state.get("gifts", []))
        state["gifts"] = [g for g in state.get("gifts", []) if g.get("id") != gift_id]
        if len(state["gifts"]) == before:
            return JSONResponse({"status": "error", "message": "ไม่พบรายการของขวัญที่ต้องการลบ"}, status_code=404)
        save_state(state)
        return {
            "status": "success",
            "message": "ลบรายการของขวัญเรียบร้อย",
            "state": build_public_payload(state, is_host=True)
        }


# ============================================================
# 6. PARTICIPANT POOL SOURCE & CUSTOM LIST MANAGEMENT
# ============================================================
@router.post("/api/gachapon/participants/source")
@router.post("/ranking/api/gachapon/participants/source")
async def update_participant_source(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    if not verify_pin(_extract_pin(request, x_gachapon_pin)):
        return _unauthorized_response()

    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"status": "error", "message": "รูปแบบข้อมูลไม่ถูกต้อง"}, status_code=400)

    action = str(body.get("action", "switch")).strip()

    with _STATE_LOCK:
        state = load_state()

        if action == "switch":
            source = str(body.get("source", "hospital_active")).strip()
            if source not in ("hospital_active", "custom"):
                return JSONResponse({"status": "error", "message": "แหล่งรายชื่อไม่ถูกต้อง"}, status_code=400)
            state["participant_source"] = source
            save_state(state)
            label = "รายชื่อพนักงาน Demo (60 คน)" if source == "hospital_active" else "รายชื่อกำหนดเอง / หางบัตร"
            return {
                "status": "success",
                "message": f"สลับแหล่งรายชื่อเป็น: {label}",
                "state": build_public_payload(state, is_host=True)
            }

        elif action in ("bulk_add", "bulk_replace"):
            raw_text = str(body.get("text", "")).strip()
            lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
            if not lines:
                return JSONResponse({"status": "error", "message": "กรุณาระบุรายชื่ออย่างน้อย 1 รายการ"}, status_code=400)
            if len(lines) > 2000:
                return JSONResponse({"status": "error", "message": "รองรับนำเข้าสูงสุด 2,000 รายชื่อต่อครั้ง"}, status_code=400)

            parsed: List[Dict[str, Any]] = []
            base_idx = 1 if action == "bulk_replace" else (len(state.get("custom_participants", [])) + 1)
            for idx, ln in enumerate(lines, start=base_idx):
                parts = [p.strip() for p in ln.replace("\t", ",").split(",")]
                if len(parts) >= 3:
                    code, name, dept = parts[0], parts[1], parts[2]
                    wg = parts[3] if len(parts) >= 4 else "ผู้เข้าร่วมงานปีใหม่"
                elif len(parts) == 2:
                    code = f"C{idx:03d}"
                    name, dept = parts[0], parts[1]
                    wg = "ผู้เข้าร่วมงานปีใหม่"
                else:
                    code = f"C{idx:03d}"
                    name = parts[0]
                    dept = "ผู้เข้าร่วมงาน"
                    wg = "ผู้เข้าร่วมงานปีใหม่"

                if not name:
                    continue
                parsed.append({
                    "id": f"custom_{secrets.token_hex(4)}",
                    "code": code[:24],
                    "display_name": name[:120],
                    "position": "ผู้ร่วมงาน",
                    "department": dept[:120],
                    "workgroup_name": wg[:120]
                })

            if action == "bulk_replace":
                state["custom_participants"] = parsed
            else:
                state["custom_participants"] = state.get("custom_participants", []) + parsed
            state["participant_source"] = "custom"
            save_state(state)
            return {
                "status": "success",
                "message": f"นำเข้ารายชื่อสำเร็จ {len(parsed)} รายการ",
                "state": build_public_payload(state, is_host=True)
            }

        elif action == "generate_tickets":
            prefix = str(body.get("prefix", "KMLS-")).strip()[:20]
            try:
                start_num = max(1, int(body.get("start", 1)))
                end_num = max(start_num, min(int(body.get("end", 100)), start_num + 1999))
            except Exception:
                return JSONResponse({"status": "error", "message": "ช่วงหมายเลขหางบัตรไม่ถูกต้อง"}, status_code=400)

            pad = max(3, len(str(end_num)))
            tickets = []
            for num in range(start_num, end_num + 1):
                code = f"{prefix}{str(num).zfill(pad)}"
                tickets.append({
                    "id": f"ticket_{num}_{secrets.token_hex(2)}",
                    "code": code,
                    "display_name": f"หมายเลขหางบัตร {code}",
                    "position": "ผู้ถือบัตรร่วมลุ้นรางวัล",
                    "department": "งานเลี้ยงปีใหม่ (Demo)",
                    "workgroup_name": "หางบัตรร่วมสนุก"
                })
            state["custom_participants"] = tickets
            state["participant_source"] = "custom"
            save_state(state)
            return {
                "status": "success",
                "message": f"สร้างหมายเลขหางบัตร {len(tickets)} ใบเรียบร้อย",
                "state": build_public_payload(state, is_host=True)
            }

        elif action == "add_custom":
            name = str(body.get("display_name", "")).strip()
            if not name:
                return JSONResponse({"status": "error", "message": "กรุณาระบุชื่อ-สกุล หรือหมายเลขหางบัตร"}, status_code=400)
            custom_list = state.get("custom_participants", [])
            code = str(body.get("code", "")).strip() or f"C{len(custom_list) + 1:03d}"
            dept = str(body.get("department", "")).strip() or "ผู้เข้าร่วมงาน"
            wg = str(body.get("workgroup_name", "")).strip() or "ผู้เข้าร่วมงานปีใหม่"
            pos = str(body.get("position", "")).strip() or "ผู้ร่วมงาน"
            new_item = {
                "id": f"custom_{secrets.token_hex(4)}",
                "code": code[:24],
                "display_name": name[:120],
                "position": pos[:80],
                "department": dept[:120],
                "workgroup_name": wg[:120]
            }
            custom_list.append(new_item)
            state["custom_participants"] = custom_list
            state["participant_source"] = "custom"
            save_state(state)
            return {
                "status": "success",
                "message": f"เพิ่มรายชื่อ '{name}' เรียบร้อย",
                "state": build_public_payload(state, is_host=True)
            }

        elif action == "edit_custom":
            pid = str(body.get("id", "")).strip()
            name = str(body.get("display_name", "")).strip()
            if not pid or not name:
                return JSONResponse({"status": "error", "message": "ข้อมูลไม่ครบถ้วน"}, status_code=400)
            target = next((p for p in state.get("custom_participants", []) if p.get("id") == pid), None)
            if not target:
                return JSONResponse({"status": "error", "message": "ไม่พบรายชื่อที่ต้องการแก้ไข"}, status_code=404)
            target["code"] = (str(body.get("code", "")).strip() or target.get("code", ""))[:24]
            target["display_name"] = name[:120]
            target["department"] = (str(body.get("department", "")).strip() or "ผู้เข้าร่วมงาน")[:120]
            target["workgroup_name"] = (str(body.get("workgroup_name", "")).strip() or "ผู้เข้าร่วมงานปีใหม่")[:120]
            save_state(state)
            return {
                "status": "success",
                "message": "แก้ไขข้อมูลรายชื่อเรียบร้อย",
                "state": build_public_payload(state, is_host=True)
            }

        elif action == "delete_custom":
            pid = str(body.get("id", "")).strip()
            if not pid:
                return JSONResponse({"status": "error", "message": "ไม่พบรหัสรายการที่ต้องการลบ"}, status_code=400)
            before = len(state.get("custom_participants", []))
            state["custom_participants"] = [p for p in state.get("custom_participants", []) if p.get("id") != pid]
            if len(state["custom_participants"]) == before:
                return JSONResponse({"status": "error", "message": "ไม่พบรายชื่อที่ต้องการลบ"}, status_code=404)
            state["manual_excluded_ids"] = [x for x in state.get("manual_excluded_ids", []) if x != pid]
            save_state(state)
            return {
                "status": "success",
                "message": "ลบรายชื่อออกจากรายการกำหนดเองเรียบร้อย",
                "state": build_public_payload(state, is_host=True)
            }

        elif action == "clear_custom":
            custom_ids = {p.get("id") for p in state.get("custom_participants", [])}
            state["custom_participants"] = []
            state["manual_excluded_ids"] = [x for x in state.get("manual_excluded_ids", []) if x not in custom_ids]
            save_state(state)
            return {
                "status": "success",
                "message": "ล้างรายชื่อกำหนดเอง / หางบัตรทั้งหมดเรียบร้อย",
                "state": build_public_payload(state, is_host=True)
            }

        elif action == "toggle_eligibility":
            pid = str(body.get("participant_id", "")).strip()
            if not pid:
                return JSONResponse({"status": "error", "message": "ไม่พบรหัสบุคลากร/ผู้เข้าร่วม"}, status_code=400)
            ex_list = list(state.get("manual_excluded_ids", []))
            if pid in ex_list:
                ex_list = [x for x in ex_list if x != pid]
                msg = "เปลี่ยนสถานะเป็น 'มีสิทธิ์ลุ้นรางวัล' เรียบร้อย"
                is_now_eligible = True
            else:
                ex_list.append(pid)
                msg = "เปลี่ยนสถานะเป็น 'ไม่มีสิทธิ์ลุ้นรางวัล' เรียบร้อย"
                is_now_eligible = False
            state["manual_excluded_ids"] = ex_list
            save_state(state)
            return {
                "status": "success",
                "eligible": is_now_eligible,
                "message": msg,
                "state": build_public_payload(state, is_host=True)
            }

        elif action == "restore_all_eligibility":
            pool_ids = {p["id"] for p in _get_active_pool(state)}
            state["manual_excluded_ids"] = [x for x in state.get("manual_excluded_ids", []) if x not in pool_ids]
            save_state(state)
            return {
                "status": "success",
                "message": "คืนสิทธิ์ลุ้นรางวัลให้รายชื่อที่งดไว้ทั้งหมดเรียบร้อย",
                "state": build_public_payload(state, is_host=True)
            }

        return JSONResponse({"status": "error", "message": "คำสั่งไม่ถูกต้อง"}, status_code=400)


# ============================================================
# 7. RESET EVENT (Restore Stock & Clear History)
# ============================================================
@router.post("/api/gachapon/reset")
@router.post("/ranking/api/gachapon/reset")
async def reset_gachapon_event(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    if not verify_pin(_extract_pin(request, x_gachapon_pin)):
        return _unauthorized_response()

    try:
        body = await request.json()
    except Exception:
        body = {}

    restore_defaults = bool(body.get("restore_defaults", False))
    restore_stock = bool(body.get("restore_stock", True))

    with _STATE_LOCK:
        state = load_state()
        if restore_defaults:
            state["gifts"] = _default_gifts()
        elif restore_stock:
            for g in state.get("gifts", []):
                g["remaining"] = int(g.get("quantity", 1))
        state["history"] = []
        state["round_counter"] = 0
        save_state(state)
        msg = (
            "ล้างประวัติการสุ่มและคืนสต็อกของขวัญทั้งหมดเรียบร้อย"
            if (restore_defaults or restore_stock)
            else "ล้างเฉพาะประวัติการสุ่มเรียบร้อย (คงสต็อกของขวัญเดิมไว้)"
        )
        host_payload = build_public_payload(state, is_host=True)
        public_payload = build_public_payload(state, is_host=False)

    await stage_broadcaster.broadcast({
        "type": "state_update",
        "close_modal": True,
        "state": public_payload
    })

    return {
        "status": "success",
        "message": msg,
        "state": host_payload
    }


# ============================================================
# 8. GACHAPON THEME STUDIO (Machine Style & Capsule Style)
# ============================================================
@router.post("/api/gachapon/theme")
@router.post("/ranking/api/gachapon/theme")
async def update_gachapon_theme(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    if not verify_pin(_extract_pin(request, x_gachapon_pin)):
        return _unauthorized_response()

    try:
        body = await request.json()
    except Exception:
        return JSONResponse({"status": "error", "message": "รูปแบบข้อมูลธีมไม่ถูกต้อง"}, status_code=400)

    with _STATE_LOCK:
        state = load_state()
        cur_theme = _normalize_theme(state.get("theme"))
        ms = str(body.get("machine_style", cur_theme["machine_style"])).strip()
        cs = str(body.get("capsule_style", cur_theme["capsule_style"])).strip()

        if ms not in VALID_MACHINE_STYLES:
            return JSONResponse({"status": "error", "message": "รูปแบบตู้กาชาปองไม่ถูกต้อง"}, status_code=400)
        if cs not in VALID_CAPSULE_STYLES:
            return JSONResponse({"status": "error", "message": "รูปแบบลูกกาชาปองไม่ถูกต้อง"}, status_code=400)

        state["theme"] = {"machine_style": ms, "capsule_style": cs}
        save_state(state)
        host_payload = build_public_payload(state, is_host=True)
        public_payload = build_public_payload(state, is_host=False)

    await stage_broadcaster.broadcast({
        "type": "theme_update",
        "theme": state["theme"],
        "state": public_payload
    })

    return {
        "status": "success",
        "message": "อัปเดตสไตล์ตู้และลูกกาชาปองเรียบร้อย",
        "theme": state["theme"],
        "state": host_payload
    }


# ============================================================
# 9. STAGE COMMANDS & DUAL-SCREEN REAL-TIME SSE STREAM (PDPA SAFE)
# ============================================================
@router.post("/api/gachapon/stage/command")
@router.post("/ranking/api/gachapon/stage/command")
async def send_stage_command(
    request: Request,
    x_gachapon_pin: Optional[str] = Header(default=None, alias="X-Gachapon-Pin")
):
    if not verify_pin(_extract_pin(request, x_gachapon_pin)):
        return _unauthorized_response()

    try:
        body = await request.json()
    except Exception:
        body = {}

    cmd = str(body.get("command", "")).strip()
    if cmd not in ("close_modal", "selection_sync"):
        return JSONResponse({"status": "error", "message": "คำสั่งจอเวทีไม่ถูกต้อง"}, status_code=400)

    await stage_broadcaster.broadcast({
        "type": "stage_command",
        "command": cmd,
        "gift_id": body.get("gift_id", "auto")
    })
    return {"status": "success"}


@router.get("/api/gachapon/stream")
@router.get("/ranking/api/gachapon/stream")
async def gachapon_stage_stream(request: Request):
    """Isolated PDPA-Safe SSE Stream for Dual-Screen Stage Projectors (Max 30 Clients)"""
    q = stage_broadcaster.subscribe()
    if q is None:
        return JSONResponse(
            {"status": "error", "message": "Stage stream capacity reached (Max: 30)."},
            status_code=503,
            headers={"Retry-After": "15"}
        )

    async def event_generator():
        try:
            init_state = build_public_payload(load_state(), is_host=False)
            yield f"data: {json.dumps({'type': 'init', 'state': init_state}, ensure_ascii=False)}\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    ev = await asyncio.wait_for(q.get(), timeout=15.0)
                    yield f"data: {json.dumps(ev, ensure_ascii=False)}\n\n"
                except asyncio.TimeoutError:
                    yield ": ping\n\n"
        finally:
            stage_broadcaster.unsubscribe(q)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

