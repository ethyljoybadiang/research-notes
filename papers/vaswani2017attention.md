---
key: vaswani2017attention
title: "Attention Is All You Need"
authors: Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser, Polosukhin
year: 2017
venue: NeurIPS 2017
doi:
url: https://arxiv.org/abs/1706.03762
pdf:
status: read
rating: 4
date_read: 2026-12-07
tags: [transformer, attention, sequence-modeling, example]
---

# Attention Is All You Need

> **One-line summary:** Replaces recurrence and convolution with self-attention alone (the Transformer), training faster and reaching state of the art on machine translation.

_This is a worked example showing how a filled-in note looks. Delete it whenever you like._

## Problem & motivation
- RNN-based sequence models process tokens one at a time, which limits parallelism during training.
- Long-range dependencies are hard to learn when the path between distant positions is long.

## Approach / method
- Core idea: an encoder–decoder built only from multi-head self-attention and position-wise feed-forward layers.
- Positional encodings (sinusoidal) inject token order, since attention itself is order-agnostic.
- Scaled dot-product attention: `softmax(QKᵀ / √d_k) V`.

## Experiments & results
| Setting / dataset | Metric | Their result | Notes |
|-------------------|--------|--------------|-------|
| WMT 2014 En→De | BLEU | 28.4 (big model) | New state of the art at the time |
| WMT 2014 En→Fr | BLEU | 41.8 (big model) | Trained at a fraction of prior cost |

## Strengths
- Highly parallel training; constant path length between any two positions.
- Simple, modular architecture that became the basis for later vision models too.

## Limitations & critiques
- Stated by the authors: attention cost grows quadratically with sequence length.
- 💡 My own: for images, patch-based variants (ViT, Swin) are needed to keep this tractable.

## Key quotes
> "The Transformer is the first transduction model relying entirely on self-attention to compute representations of its input and output without using sequence-aligned RNNs or convolution."

## Relevance to my research
- 💡 Background for any section that explains attention-based backbones.

## Follow-ups
- [ ] Read Dosovitskiy et al. 2021 (ViT) and Liu et al. 2021 (Swin Transformer).

## Related notes
-
