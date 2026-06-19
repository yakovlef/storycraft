import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

const TEXT_MODEL = 'openai/gpt-4o-mini';
const IMAGE_MODEL = 'google/gemini-2.5-flash-image';
const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';

interface ImageOptions {
  referenceImage?: Buffer;
  aspectRatio?: string;
}

interface OpenRouterImage {
  type: string;
  image_url?: { url: string };
}

interface OpenRouterChoice {
  message?: { content?: string; images?: OpenRouterImage[] };
}

@Injectable()
export class AiService {
  private openai: OpenAI;
  private apiKey: string;

  constructor(private config: ConfigService) {
    this.apiKey = this.config.getOrThrow<string>('OPENROUTER_API_KEY');
    this.openai = new OpenAI({
      apiKey: this.apiKey,
      baseURL: OPENROUTER_BASE,
    });
  }

  async generateText(systemMessage: string, userMessage: string): Promise<string> {
    const response = await this.openai.chat.completions.create({
      model: TEXT_MODEL,
      messages: [
        { role: 'system', content: systemMessage },
        { role: 'user', content: userMessage },
      ],
      max_tokens: 800,
      temperature: 0.8,
    });
    return response.choices[0]?.message?.content?.trim() ?? '';
  }

  async *streamText(
    systemMessage: string,
    userMessage: string,
  ): AsyncGenerator<string> {
    const stream = await this.openai.chat.completions.create({
      model: TEXT_MODEL,
      messages: [
        { role: 'system', content: systemMessage },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.8,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) yield delta;
    }
  }

  async describeScene(paragraph: string): Promise<string> {
    const system = [
      "You turn a paragraph from a children's story into a short visual brief for an illustrator.",
      'Reply in English with one or two sentences describing only what is visible:',
      'the characters, their action, the setting and the mood.',
      'Do not include any quotes, dialogue, story text, letters or words meant to be drawn.',
      'No preamble, output only the description.',
    ].join(' ');
    return this.generateText(system, paragraph);
  }

  async generateImage(prompt: string, options: ImageOptions = {}): Promise<Buffer> {
    const userContent: Array<
      { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
    > = [{ type: 'text', text: prompt }];

    if (options.referenceImage) {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:image/png;base64,${options.referenceImage.toString('base64')}`,
        },
      });
    }

    const res = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: IMAGE_MODEL,
        modalities: ['image', 'text'],
        messages: [{ role: 'user', content: userContent }],
        ...(options.aspectRatio
          ? { image_config: { aspect_ratio: options.aspectRatio } }
          : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Image generation failed (${res.status}): ${body}`);
    }

    const data = (await res.json()) as { choices: OpenRouterChoice[] };
    const url = data.choices[0]?.message?.images?.[0]?.image_url?.url;
    if (!url) {
      const text = data.choices[0]?.message?.content?.trim();
      throw new Error(
        `Image generation returned no image${text ? `: ${text}` : ''}`,
      );
    }

    const base64 = url.startsWith('data:') ? url.split(',', 2)[1] : url;
    return Buffer.from(base64, 'base64');
  }
}
