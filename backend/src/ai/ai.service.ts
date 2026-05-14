import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

@Injectable()
export class AiService {
  private openai: OpenAI;

  constructor(private config: ConfigService) {
    this.openai = new OpenAI({
      apiKey: this.config.getOrThrow<string>('OPENAI_API_KEY'),
    });
  }

  async generateText(
    textPrompt: string,
    childName: string,
    style?: string,
  ): Promise<string> {
    const systemMessage = [
      'Ты — детский писатель. Пиши добрые, увлекательные истории для детей.',
      'Текст должен быть на русском языке, простой и понятный для ребёнка.',
      style ? `Стиль: ${style}.` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemMessage },
        {
          role: 'user',
          content: `Напиши текст для страницы детской книжки. Главного героя зовут ${childName}. Задание: ${textPrompt}`,
        },
      ],
      max_tokens: 500,
      temperature: 0.8,
    });

    return response.choices[0]?.message?.content?.trim() ?? '';
  }

  async generateImage(
    imagePrompt: string,
    childName: string,
    style?: string,
  ): Promise<Buffer> {
    const fullPrompt = [
      `Children's book illustration for a character named ${childName}.`,
      imagePrompt,
      style ? `Style: ${style}.` : 'Style: colorful, friendly, cartoon.',
      'Safe for children, no text on image.',
    ].join(' ');

    const response = await this.openai.images.generate({
      model: 'dall-e-3',
      prompt: fullPrompt,
      n: 1,
      size: '1024x1024',
      response_format: 'b64_json',
    });

    const b64 = response.data?.[0]?.b64_json;
    if (!b64) throw new Error('No image data received from DALL-E');
    return Buffer.from(b64, 'base64');
  }
}
