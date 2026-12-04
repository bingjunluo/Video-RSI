<div align="center">

# FrameRouter: Frame Budget Routing for Long-Video Understanding on Video-MME-v2 and Beyond

Bingjun Luo · Jialin Guo · Siqi Li

![NeurIPS 2026](https://img.shields.io/badge/NeurIPS-2026-6f42c1.svg)
[![arXiv · 2611.23055](https://img.shields.io/badge/arXiv-2611.23055-b31b1b.svg)](https://arxiv.org/abs/2611.23055)
[![Project Page](https://img.shields.io/badge/Project%20Page-0E7490.svg)](https://bingjunluo.github.io/FrameRouter/)
[![Dataset · Video-MME-v2](https://img.shields.io/badge/Dataset-Video--MME--v2-387e66.svg)](https://huggingface.co/datasets/MME-Benchmarks/Video-MME-v2/tree/main)
[![Code license · MIT](https://img.shields.io/badge/Code-MIT-blue.svg)](#license)

[Overview](#overview) · [Quick Start](#quick-start) · [Evaluation](#evaluation) · [Method to Code](#method-to-code) · [Results](#results) · [Citation](#citation)

</div>

## Updates

- [2026/12/03] Released the FrameRouter code.
- [2026/09/28] Accepted to NeurIPS 2026.

## Overview

FrameRouter is a training-free method for long-video question answering. A text-only router estimates evidence demand from the question and its answer choices. An allocator assigns a frame budget to each question while matching the uniform baseline's average. A frozen vision-language model answers each question once using frames sampled uniformly from the full video at the assigned budget.

[![FrameRouter compares fixed and question-dependent frame budgets at the same average budget.](assets/overview.gif)](assets/overview.gif)

## Quick Start

Run the commands below from the repository root with Python 3.10 or newer. The client sends requests to a running model server.

### 1. Install client dependencies

```bash
python3.10 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

### 2. Prepare Video-MME-v2

Get the metadata, video archives, and `subtitle.zip` from the [Video-MME-v2 dataset](https://huggingface.co/datasets/MME-Benchmarks/Video-MME-v2/tree/main). Extract the videos and subtitles before running the script. Keep the rows in `test.parquet` in their original order so the evaluator can score the original four-question groups.

| Variable | What to set |
| --- | --- |
| `PARQUET` | Path to the metadata file, for example `/path/to/Video-MME-v2/test.parquet` |
| `VIDEO_DIR` | Directory containing `<video_id>.mp4`, for example `001.mp4` |
| `SUBTITLE_DIR` | Directory containing `<video_id>.jsonl`, for example `001.jsonl` |

Use the `video_id` values from the metadata as filenames, including any leading zeros. The subtitle JSONL uses `text`, `start_time`, and `end_time` per line, with timestamps in seconds.

### 3. Connect the model server

Start a Qwen3.5 vision-language model on a [vLLM OpenAI-compatible server](https://docs.vllm.ai/en/latest/features/multimodal_inputs/). For the paper's Qwen3.5-397B-A17B checkpoint, see the serving example in the [model card](https://huggingface.co/Qwen/Qwen3.5-397B-A17B#vllm). Use the served model name as `MODEL`. The default pipeline sends up to 96 images in one request and uses the `enable_thinking` chat-template option. Configure the server to accept this number of images, with enough context for the images, subtitles, question, and model response.

```bash
export PARQUET="/path/to/Video-MME-v2/test.parquet"
export VIDEO_DIR="/path/to/Video-MME-v2/videos"
export SUBTITLE_DIR="/path/to/Video-MME-v2/subtitles"
export OPENAI_BASE_URL="http://127.0.0.1:8000/v1"
export MODEL="qwen35-think"
```

Replace the three example paths and set the endpoint to your server's API base URL. Set `OPENAI_API_KEY` in your shell if the server requires authentication.

### 4. Run the full benchmark

```bash
OUTPUT_DIR=results/framerouter_think_sub bash framerouter/run_videommev2.sh
```

The wrapper runs the Thinking configuration with interleaved subtitles and a mean budget of 64 frames. The paper's main Video-MME-v2 experiments use Qwen3.5-397B-A17B. See the [supplementary README](framerouter/README.md) for the original experiment environment and code layout.

## Evaluation

The full benchmark command runs question routing, answer inference, and Video-MME-v2 scoring. The `nframe` column in `routes.tsv` records the allocated budget and averages 64 with the default settings.

The answer stage uses the prompt format from the official Video-MME-v2 evaluation script. The `framerouter/scoring.py` module wraps Video-MME-v2 scoring.

### Output files

| File | Contents |
| --- | --- |
| `parser.tsv` | Per-question routing scores |
| `routes.tsv` | Selected route and frame budget for each question |
| `predictions.tsv` | Predicted answers and raw model responses |
| `predictions_scored.tsv` | Per-question scores |
| `predictions_rating.json` | Aggregate Video-MME-v2 group scores |

## Method to Code

| Component | Implementation |
| --- | --- |
| Question-only evidence-demand routing | [router_prompt.py](framerouter/framerouter/router_prompt.py) · [router.py](framerouter/framerouter/router.py) |
| Fixed-mean frame budget allocation | [allocation.py](framerouter/framerouter/allocation.py) |
| Full-video uniform sampling and selected-budget inference | [policy.py](framerouter/framerouter/policy.py) · [inference helpers](exp_scripts/test_video_mme_v2_openai.py) |
| Video-MME-v2 scoring | [scoring.py](framerouter/framerouter/scoring.py) |
| End-to-end pipeline | [pipeline.py](framerouter/framerouter/pipeline.py) · [run_videommev2.sh](framerouter/run_videommev2.sh) |

## Results

Thinking accuracy from Tables 1–2 of the [paper](https://arxiv.org/abs/2611.23055), using Qwen3.5-397B-A17B at a mean budget of 64 frames per question.

| Benchmark | Setting | Uniform 64 (%) | FrameRouter (%) |
| --- | --- | ---: | ---: |
| Video-MME-v2 | With subtitles | 48.9 | **53.3** |
| Video-MME-v2 | Without subtitles | 39.3 | **42.9** |
| LongVideoBench | With subtitles | 70.4 | **73.1** |
| LongVideoBench | Without subtitles | 68.1 | **71.0** |
| MVBench | — | 74.2 | **75.4** |
| VideoMMMU | — | 84.7 | **86.0** |

The Quick Start runs FrameRouter on Video-MME-v2 with interleaved subtitles. The paper describes the other evaluation settings.

## Citation

```bibtex
@article{luo2026framerouter,
  title   = {{FrameRouter}: Frame Budget Routing for Long-Video Understanding on {Video-MME-v2} and Beyond},
  author  = {Luo, Bingjun and Guo, Jialin and Li, Siqi},
  journal = {arXiv preprint arXiv:2611.23055},
  year    = {2026},
  url     = {https://arxiv.org/abs/2611.23055}
}
```

## License

The [MIT License](LICENSE) covers the original FrameRouter code and documentation in `framerouter/`, along with `README.md`, `requirements.txt`, and `CITATION.cff`.
