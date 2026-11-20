# 提供样本推理接口，按规则提取购物条件并生成带证据引用的推荐理由。
from decimal import Decimal
import re
import unicodedata
from typing import Annotated, Literal

from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field

app = FastAPI(title="寻物内部样本推理", version="1.0.0")

CATEGORY_PATTERNS = {
    "headphones": r"耳机|耳塞|降噪|头戴|入耳",
    "computer": r"电脑|笔记本|台式|主机",
    "food": r"吃|食品|零食|坚果|速食|方便面|拌面|水果|生鲜|苹果",
}
FORMAT_PATTERNS = {
    "headphones": {"overEar": r"头戴|罩耳", "inEar": r"入耳|耳塞"},
    "computer": {"laptop": r"笔记本", "desktop": r"台式|主机"},
    "food": {"snacks": r"零食|坚果", "instant": r"速食|方便面|拌面", "fresh": r"水果|生鲜|苹果"},
}
COLORS = {
    "黑色": "黑", "白色": "白", "蓝色": "蓝", "粉色": "粉", "银色": "银",
    "绿色": "绿", "红色": "红", "灰色": "灰", "金色": "金", "紫色": "紫",
}
COLOR = re.compile("|".join(["曜石黑", "天空蓝", "天际蓝", "云岩白", *COLORS]))
AMOUNT = r"(\d[\d,]*(?:\.\d+)?)\s*([万千k])?"
BUDGET = re.compile(rf"{AMOUNT}\s*(?:元|块|以内|以下|封顶)|预算\s*(?:为|是|上限)?\s*{AMOUNT}", re.I)


class ContractModel(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)


class Criteria(ContractModel):
    category: Literal["computer", "headphones", "food"] | None = None
    format: Literal["laptop", "desktop", "overEar", "inEar", "snacks", "instant", "fresh", "any"] | None = None
    model: Annotated[str, Field(min_length=1, max_length=80)] | None = None
    spec: Annotated[str, Field(min_length=1, max_length=60)] | None = None
    usage: Literal["commute", "office"] | None = None
    budgetCents: Annotated[int, Field(ge=1, le=2_147_483_647)] | None = None
    budgetUnlimited: bool | None = None
    noiseCancellation: bool | None = None


class ModelHint(ContractModel):
    model: Annotated[str, Field(min_length=1, max_length=80)]
    category: Literal["computer", "headphones", "food"]
    specs: list[str]


class RequirementsInput(ContractModel):
    text: Annotated[str, Field(min_length=1, max_length=160)]
    confirmed: Criteria
    models: list[ModelHint]


class RequirementsResult(ContractModel):
    candidates: Criteria
    suggestedQuestion: Literal["category", "format", "budget"] | None


class ReasonProduct(ContractModel):
    productId: str
    evidence: dict[str, str]


class ReasonsInput(ContractModel):
    products: Annotated[list[ReasonProduct], Field(min_length=1, max_length=3)]


class Reason(ContractModel):
    productId: str
    text: str
    evidenceRefs: Annotated[list[str], Field(min_length=1, max_length=1)]


class ReasonsResult(ContractModel):
    reasons: Annotated[list[Reason], Field(max_length=3)]


@app.get("/health", include_in_schema=False)
def health():
    return {"status": "ok"}


@app.post("/internal/v1/inference/requirements", response_model=RequirementsResult)
def requirements(request: RequirementsInput):
    text = unicodedata.normalize("NFKC", request.text).strip()
    hint = next((item for item in request.models if item.model.casefold() in text.casefold()), None)
    category = hint.category if hint else next(
        (name for name, pattern in CATEGORY_PATTERNS.items() if re.search(pattern, text)), None
    )
    active_category = category or request.confirmed.category
    product_format = next(
        (name for name, pattern in FORMAT_PATTERNS.get(active_category, {}).items() if re.search(pattern, text)), None
    )
    model = hint.model if hint else None
    active_model = model or (request.confirmed.model if active_category == request.confirmed.category else None)
    color = COLOR.search(text)
    spec = COLORS.get(color[0], color[0]) if active_model and color else None
    if active_model and not spec:
        active_hint = next((item for item in request.models if item.model == active_model), None)
        if active_hint:
            spec = next((value for value in active_hint.specs if unicodedata.normalize("NFKC", value) in text), None)
    usage = "commute" if re.search(r"通勤|地铁", text) else "office" if "办公" in text else None
    amount = BUDGET.search(text)
    budget = None
    if amount:
        number, unit = (amount[1], amount[2]) if amount[1] else (amount[3], amount[4])
        cents = Decimal(number.replace(",", "")) * {"万": 1_000_000, "千": 100_000, "k": 100_000}.get((unit or "").lower(), 100)
        if cents == cents.to_integral_value() and 0 < cents <= 2_147_483_647:
            budget = int(cents)
    unlimited = True if budget is None and re.search(r"预算不限|不限制预算|不限预算", text) else None
    noise = None
    if active_category == "headphones" and "降噪" in text:
        noise = not re.search(r"(?:不用|不需要|不要|不必|取消)降噪", text)
    candidates = Criteria(
        category=category, format=product_format, model=model, spec=spec, usage=usage,
        budgetCents=budget, budgetUnlimited=unlimited, noiseCancellation=noise,
    )
    suggestion = None
    if active_category is None:
        suggestion = "category"
    elif not active_model:
        same_category = active_category == request.confirmed.category
        if product_format is None and not (same_category and request.confirmed.format):
            suggestion = "format"
        elif budget is None and not unlimited and not (
            same_category and (request.confirmed.budgetCents or request.confirmed.budgetUnlimited)
        ):
            suggestion = "budget"
    return RequirementsResult(candidates=candidates, suggestedQuestion=suggestion)


@app.post("/internal/v1/inference/reasons", response_model=ReasonsResult)
def reasons(request: ReasonsInput):
    return ReasonsResult(reasons=[
        Reason(productId=product.productId, text=product.evidence["summary"], evidenceRefs=["summary"])
        for product in request.products if product.evidence.get("summary")
    ])
