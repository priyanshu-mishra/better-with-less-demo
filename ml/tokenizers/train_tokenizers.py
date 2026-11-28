"""Train Domain-Specific Subword Tokenizers from Scratch.

Mirrors Section 3.3 & Figure 3 of Ding et al. (2025):
  - BPE (V=500): optimal for Proprietary Decoder-Only and Encoder-Decoder.
  - WordPiece (V=1000): optimal for Proprietary Encoder-Only Bi-Encoder.
  - Unigram (V=500): comparative baseline for the Tokenizer Lab.

All tokenizers share identical special token IDs:
  0: [PAD], 1: [BOS], 2: [EOS], 3: [SEP], 4: [UNK]
"""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Dict, Iterable, List

import pandas as pd
from tokenizers import Tokenizer, decoders, models, normalizers, pre_tokenizers, trainers

SPECIAL_TOKENS: List[str] = ["[PAD]", "[BOS]", "[EOS]", "[SEP]", "[UNK]"]
PAD_ID = 0
BOS_ID = 1
EOS_ID = 2
SEP_ID = 3
UNK_ID = 4


def _build_corpus_iterator(texts: Iterable[str]) -> Iterable[str]:
    for t in texts:
        s = str(t).strip()
        if s:
            yield s


def train_bpe(corpus: List[str], vocab_size: int = 500) -> Tokenizer:
    tok = Tokenizer(models.BPE(unk_token="[UNK]"))
    tok.normalizer = normalizers.Sequence([normalizers.NFKC(), normalizers.Lowercase()])
    tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tok.decoder = decoders.ByteLevel()
    trainer = trainers.BpeTrainer(
        vocab_size=vocab_size,
        min_frequency=2,
        special_tokens=SPECIAL_TOKENS,
        initial_alphabet=pre_tokenizers.ByteLevel.alphabet(),
    )
    tok.train_from_iterator(_build_corpus_iterator(corpus), trainer=trainer)
    return tok


def train_wordpiece(corpus: List[str], vocab_size: int = 1000) -> Tokenizer:
    tok = Tokenizer(models.WordPiece(unk_token="[UNK]"))
    tok.normalizer = normalizers.Sequence([normalizers.NFKC(), normalizers.Lowercase()])
    tok.pre_tokenizer = pre_tokenizers.Whitespace()
    tok.decoder = decoders.WordPiece(prefix="##")
    trainer = trainers.WordPieceTrainer(
        vocab_size=vocab_size,
        min_frequency=2,
        special_tokens=SPECIAL_TOKENS,
    )
    tok.train_from_iterator(_build_corpus_iterator(corpus), trainer=trainer)
    return tok


def train_unigram(corpus: List[str], vocab_size: int = 500) -> Tokenizer:
    tok = Tokenizer(models.Unigram())
    tok.normalizer = normalizers.Sequence([normalizers.NFKC(), normalizers.Lowercase()])
    tok.pre_tokenizer = pre_tokenizers.Metaspace()
    tok.decoder = decoders.Metaspace()
    trainer = trainers.UnigramTrainer(
        vocab_size=vocab_size,
        special_tokens=SPECIAL_TOKENS,
        unk_token="[UNK]",
    )
    tok.train_from_iterator(_build_corpus_iterator(corpus), trainer=trainer)
    return tok


def train_all_tokenizers(corpus: List[str], out_dir: Path) -> Dict[str, Tokenizer]:
    out_dir.mkdir(parents=True, exist_ok=True)
    bpe = train_bpe(corpus, vocab_size=500)
    wp = train_wordpiece(corpus, vocab_size=1000)
    uni = train_unigram(corpus, vocab_size=500)

    bpe.save(str(out_dir / "bpe_500.json"))
    wp.save(str(out_dir / "wordpiece_1000.json"))
    uni.save(str(out_dir / "unigram_500.json"))

    return {
        "bpe_500": bpe,
        "wordpiece_1000": wp,
        "unigram_500": uni,
    }


def load_tokenizers(tok_dir: Path) -> Dict[str, Tokenizer]:
    return {
        "bpe_500": Tokenizer.from_file(str(tok_dir / "bpe_500.json")),
        "wordpiece_1000": Tokenizer.from_file(str(tok_dir / "wordpiece_1000.json")),
        "unigram_500": Tokenizer.from_file(str(tok_dir / "unigram_500.json")),
    }


def clean_display_token(tok: str) -> str:
    """Make ByteLevel/Metaspace tokens readable for UI chips."""
    return tok.replace("Ġ", " ").replace("▁", " ").strip() or tok


def tokenize_comparison(text: str, tokenizers: Dict[str, Tokenizer]) -> Dict[str, List[str]]:
    return {
        name: [t for t in tok.encode(text).tokens if t not in SPECIAL_TOKENS]
        for name, tok in tokenizers.items()
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Train BPE-500, WordPiece-1000, Unigram-500 tokenizers.")
    parser.add_argument("--train-parquet", type=str, default="artifacts/data/train.parquet")
    parser.add_argument("--registry-parquet", type=str, default="artifacts/data/merchant_registry.parquet")
    parser.add_argument("--out-dir", type=str, default="artifacts/tokenizers")
    args = parser.parse_args()

    train_df = pd.read_parquet(args.train_parquet)
    reg_df = pd.read_parquet(args.registry_parquet)
    corpus = (
        train_df["raw_text"].astype(str).tolist()
        + train_df["canonical_name"].astype(str).tolist()
        + reg_df["canonical_name"].astype(str).tolist()
    )
    toks = train_all_tokenizers(corpus, Path(args.out_dir))
    for k, v in toks.items():
        print(f"Trained {k:16s}: vocab_size={v.get_vocab_size()}")


if __name__ == "__main__":
    main()
