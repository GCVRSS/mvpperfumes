"""Assistente virtual da loja: entende pedidos em português e recomenda perfumes do catálogo.

É baseado em regras (palavras-chave), sem custo de API. Pode ser trocado por um modelo de linguagem depois,
mantendo o mesmo formato de resposta.
"""
import re
import unicodedata

from .models import Product


def _norm(text):
    text = unicodedata.normalize("NFKD", text.lower())
    return "".join(c for c in text if not unicodedata.combining(c))


# palavra-chave -> (campo, valor) usado para pontuar perfumes
KEYWORDS = {
    "doce": [("family", "gourmand"), ("note", "baunilha"), ("note", "caramelo"), ("note", "pralin")],
    "gourmand": [("family", "gourmand")],
    "baunilha": [("note", "baunilha")],
    "cafe": [("note", "cafe")],
    "amadeirad": [("family", "amadeirado"), ("note", "cedro"), ("note", "sandalo")],
    "madeira": [("family", "amadeirado")],
    "oud": [("note", "oud")],
    "arabe": [("family", "oriental")],
    "oriental": [("family", "oriental")],
    "especiad": [("note", "canela"), ("note", "pimenta"), ("note", "cardamomo"), ("note", "acafrao")],
    "fresco": [("family", "fresco"), ("family", "citrico"), ("family", "aromatico")],
    "verao": [("family", "fresco"), ("family", "citrico"), ("occasion", "dia")],
    "calor": [("family", "fresco"), ("family", "citrico")],
    "citric": [("family", "citrico"), ("note", "bergamota"), ("note", "limao"), ("note", "toranja")],
    "frutad": [("family", "frutado"), ("note", "abacaxi"), ("note", "frutas")],
    "floral": [("family", "floral"), ("note", "rosa"), ("note", "jasmim")],
    "rosa": [("note", "rosa")],
    "noite": [("occasion", "noite")],
    "balada": [("occasion", "noite")],
    "festa": [("occasion", "noite")],
    "encontro": [("occasion", "encontro")],
    "romant": [("occasion", "encontro")],
    "trabalho": [("occasion", "trabalho")],
    "escritorio": [("occasion", "trabalho")],
    "dia a dia": [("occasion", "dia")],
    "diario": [("occasion", "dia")],
    "inverno": [("occasion", "inverno")],
    "frio": [("occasion", "inverno")],
    "marcante": [("occasion", "noite"), ("family", "oriental")],
    "fixacao": [("concentration", "extrait"), ("family", "oriental")],
    "duradour": [("concentration", "extrait"), ("family", "oriental")],
}

GENDER_WORDS = {
    "masculino": ["masculin", "homem", "homens", "ele ", "marido", "namorado", "pai", "irmao"],
    "feminino": ["feminin", "mulher", "mulheres", "ela ", "esposa", "namorada", "mae", "irma"],
    "unissex": ["unissex", "compartilhar"],
}


def _price_limit(text):
    m = re.search(r"(?:ate|menos de|abaixo de|max(?:imo)?|no maximo)\s*r?\$?\s*(\d{2,4})", text)
    if m:
        return float(m.group(1))
    if any(w in text for w in ["economic", "em conta", "promoc", "desconto", "oferta"]):
        return 260.0
    return None


def _haystack(p):
    notes = p.notes_top + p.notes_heart + p.notes_base
    return {
        "family": _norm(p.family),
        "note": _norm(" ".join(notes)),
        "occasion": _norm(" ".join(p.occasions)),
        "concentration": _norm(p.concentration),
    }


REFINE = ("mostrar", "algo mais", "mais ", "e ", "agora", "tem ", "ver ")


def answer(message, context=""):
    text = " " + _norm(message) + " "
    # Pedidos de refinamento ("mostrar mais baratos", "algo mais fresco") herdam o pedido anterior.
    if context and _norm(message).startswith(REFINE):
        text = " " + _norm(context) + " " + text
    if "mais barat" in text:
        text += " ate 260 "

    if re.search(r"\b(oi|ola|bom dia|boa tarde|boa noite|e ai)\b", text) and len(text) < 25:
        return {
            "reply": "Olá! Sou o Assistente Virtual da Essenza. Me conte para quem é o perfume, a ocasião "
            "e o estilo (doce, amadeirado, fresco…) que eu monto uma seleção para você.",
            "products": [],
            "suggestions": ["Perfume doce feminino", "Masculino para a noite", "Presente até R$ 250", "Algo fresco para o verão"],
        }
    if any(w in text for w in ["frete", "entrega", "prazo", "envio"]):
        return {
            "reply": "Enviamos para todo o Brasil. O frete é grátis a partir de R$ 299 e o prazo médio é de 2 a 7 dias úteis. "
            "Pedidos pagos no Pix até as 14h saem no mesmo dia.",
            "products": [], "suggestions": ["Ver promoções", "Formas de pagamento"],
        }
    if any(w in text for w in ["pagamento", "pagar", "pix", "cartao", "parcel"]):
        return {
            "reply": "Aceitamos Pix (5% de desconto), cartão de crédito em até 10x sem juros e boleto.",
            "products": [], "suggestions": ["Ver promoções", "Mais vendidos"],
        }
    if any(w in text for w in ["original", "falsif", "autentic", "contratipo"]):
        return {
            "reply": "Todos os nossos perfumes são originais, importados diretamente de distribuidores oficiais dos Emirados Árabes, "
            "com nota fiscal e lacre de fábrica.",
            "products": [], "suggestions": ["Mais vendidos", "Lançamentos"],
        }
    if any(w in text for w in ["troca", "devolu", "arrepend"]):
        return {
            "reply": "Você tem 7 dias após o recebimento para devolver produtos lacrados, sem custo. É só abrir a solicitação na sua Área do Cliente.",
            "products": [], "suggestions": ["Ir para minha conta"],
        }

    products = list(Product.objects.select_related("brand"))
    gender = next((g for g, words in GENDER_WORDS.items() if any(w in text for w in words)), None)
    limit = _price_limit(text)
    wants_sale = any(w in text for w in ["promoc", "desconto", "oferta"])
    wants_new = any(w in text for w in ["lancament", "novidade", "novo"])
    wants_best = any(w in text for w in ["mais vendid", "famoso", "popular", "sucesso", "melhor"])

    matched_keywords = [k for k in KEYWORDS if k in text]
    brand_hit = [p.brand.name for p in products if _norm(p.brand.name) in text]

    scored = []
    for p in products:
        if gender and p.gender not in (gender, "unissex"):
            continue
        if limit and float(p.price) > limit:
            continue
        if wants_sale and not p.on_sale:
            continue
        if brand_hit and p.brand.name not in brand_hit:
            continue
        hay = _haystack(p)
        score = 0.0
        for k in matched_keywords:
            for field, val in KEYWORDS[k]:
                if val in hay[field]:
                    score += 2 if field == "family" else 1
        if wants_new and p.is_new:
            score += 3
        if wants_best and p.is_bestseller:
            score += 3
        if gender and p.gender == gender:
            score += 0.5
        score += float(p.rating) / 10
        scored.append((score, p))

    scored.sort(key=lambda x: -x[0])
    picks = [p for _, p in scored[:3]]

    if not picks:
        return {
            "reply": "Não encontrei nada com todos esses filtros. Que tal aumentar um pouco a faixa de preço ou me dizer outro estilo?",
            "products": [],
            "suggestions": ["Mais vendidos", "Ver promoções", "Perfume doce"],
        }

    parts = []
    labels = {"verao": "verão", "cafe": "café", "arabe": "árabe", "especiad": "especiados", "amadeirad": "amadeirados",
              "citric": "cítricos", "frutad": "frutados", "romant": "romântico", "diario": "diário", "fixacao": "fixação",
              "duradour": "duradouros", "escritorio": "escritório"}
    if gender:
        parts.append(gender)
    if matched_keywords:
        parts.append(", ".join(sorted({labels.get(k, k) for k in matched_keywords}))[:60])
    if limit:
        parts.append(f"até R$ {limit:.0f}")
    resumo = " · ".join(parts) if parts else "o seu perfil"
    first = picks[0]
    reply = (
        f"Separei {len(picks)} opções pensando em {resumo}. Minha principal indicação é o "
        f"{first.brand.name} {first.name}: {first.tagline.lower() if first.tagline else 'uma escolha certeira'}."
    )
    return {
        "reply": reply,
        "products": picks,
        "suggestions": ["Mostrar mais baratos", "Algo mais fresco", "Ver lançamentos", "Formas de pagamento"],
    }
