#!/usr/bin/env python3
"""
MLX Model Inference Script
Handles running MLX models for GENT desktop assistant.
"""

import argparse
import json
import sys
from pathlib import Path

try:
    import mlx.core as mx
    import mlx.nn as nn
    from mlx_lm import load, generate
except ImportError:
    print(json.dumps({"error": "MLX not installed. Install with: pip install mlx mlx-lm"}))
    sys.exit(1)


def main():
    parser = argparse.ArgumentParser(description='Run MLX model inference')
    parser.add_argument('--model', type=str, required=True, help='Model ID or path')
    parser.add_argument('--prompt', type=str, required=True, help='User prompt')
    parser.add_argument('--system-prompt', type=str, default='', help='System prompt')
    parser.add_argument('--max-tokens', type=int, default=512, help='Maximum tokens to generate')
    parser.add_argument('--temp', type=float, default=0.7, help='Sampling temperature')
    
    args = parser.parse_args()
    
    try:
        # Model path mapping (from model config)
        model_paths = {
            'gpt-oss-20b-mxfp4-q8': 'mlx-community/gpt-oss-20b-MXFP4-Q8',
            'qwen3-4b-instruct': 'mlx-community/Qwen3-4B-Instruct-2507',
            'qwen3-8b-mlx-4bit': 'Qwen/Qwen3-8B-MLX-4bit',
            'qwen3-14b-mlx-4bit': 'Qwen/Qwen3-14B-MLX-4bit',
            'qwen3-1.7b-mlx-6bit': 'Qwen/Qwen3-1.7B-MLX-6bit',
        }
        
        model_path = model_paths.get(args.model, args.model)
        
        # Load model
        model, tokenizer = load(model_path)
        
        # Build full prompt with system prompt
        if args.system_prompt:
            full_prompt = f"{args.system_prompt}\n\n{args.prompt}"
        else:
            full_prompt = args.prompt
        
        # Generate response
        response = generate(
            model,
            tokenizer,
            prompt=full_prompt,
            max_tokens=args.max_tokens,
            temp=args.temp,
        )
        
        # Return JSON response
        result = {
            "text": response,
            "model": model_path,
        }
        
        print(json.dumps(result))
        
    except Exception as e:
        error_result = {
            "error": str(e),
            "model": args.model,
        }
        print(json.dumps(error_result))
        sys.exit(1)


if __name__ == '__main__':
    main()

