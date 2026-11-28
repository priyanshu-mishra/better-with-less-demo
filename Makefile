.PHONY: eval-llm setup setup-web train-lecture train-full export-traces serve-api serve-web test build-web

UV := $(shell PATH="/opt/homebrew/bin:$$HOME/.local/bin:$$PATH" which uv)
PYTHON := .venv/bin/python
DIFFICULTY ?= realistic

setup:
	$(UV) venv --python 3.12 .venv
	$(UV) pip install --python .venv/bin/python -e ".[dev]"

setup-llm:
	$(UV) pip install --python .venv/bin/python -e ".[llm,dev]"

setup-web:
	cd apps/web && npm install

train-lecture:
	$(PYTHON) -m ml.train_all --mode lecture --device auto --difficulty $(DIFFICULTY)

train-full:
	$(PYTHON) -m ml.train_all --mode full --device auto --difficulty $(DIFFICULTY)

eval-llm:
	$(PYTHON) -m ml.eval_small_llm --variants zeroshot,fewshot,lora --device auto

export-traces:
	$(PYTHON) -m ml.export_traces

serve-api:
	$(PYTHON) -m uvicorn services.inference.main:app --host 0.0.0.0 --port 8000 --reload

serve-web:
	cd apps/web && npm run dev

build-web:
	cd apps/web && npm run typecheck && npm run build

test:
	$(PYTHON) -m pytest ml/tests services/inference/tests -v
