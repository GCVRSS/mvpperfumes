"""Programa de fidelidade: 1 ponto a cada R$ 1 em pedidos não cancelados."""
from decimal import Decimal

from django.db.models import Sum

TIERS = [
    {"name": "Bronze", "min": 0, "perks": ["1 ponto por real", "Cupom de aniversário"]},
    {"name": "Prata", "min": 800, "perks": ["Frete grátis sem mínimo", "Acesso antecipado a lançamentos"]},
    {"name": "Ouro", "min": 2000, "perks": ["Amostra grátis em todo pedido", "5% off permanente"]},
    {"name": "Black", "min": 5000, "perks": ["Atendimento VIP no WhatsApp", "Embalagem presente grátis", "Convites para eventos"]},
]
REDEEM_POINTS = 500  # 500 pontos viram um cupom de 10%
REDEEM_PERCENT = 10


def summary(user):
    earned = user.orders.exclude(status="cancelado").aggregate(t=Sum("total"))["t"] or Decimal("0")
    earned = int(earned)
    spent = user.redemptions.aggregate(t=Sum("points"))["t"] or 0
    tier_i = max(i for i, t in enumerate(TIERS) if earned >= t["min"])
    tier = TIERS[tier_i]
    nxt = TIERS[tier_i + 1] if tier_i + 1 < len(TIERS) else None
    progress = 1.0 if not nxt else (earned - tier["min"]) / (nxt["min"] - tier["min"])
    return {
        "earned": earned,
        "available": earned - spent,
        "spent": spent,
        "tier": tier["name"],
        "next_tier": nxt["name"] if nxt else None,
        "to_next": (nxt["min"] - earned) if nxt else 0,
        "progress": round(progress, 3),
        "tiers": TIERS,
        "redeem_points": REDEEM_POINTS,
        "redeem_percent": REDEEM_PERCENT,
    }
