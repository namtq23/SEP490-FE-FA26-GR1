import { describe, expect, it } from 'vitest';
import { decodeFeedbackBytes } from './feedback-file';

describe('decodeFeedbackBytes (UC-D06)', () => {
  it('reads UTF-8 files as UTF-8', () => {
    const bytes = new TextEncoder().encode('[GUIDE] 导游,5');
    expect(decodeFeedbackBytes(bytes.buffer as ArrayBuffer)).toEqual({ text: '[GUIDE] 导游,5', encoding: 'utf-8' });
  });

  it('falls back to GBK when the bytes are not valid UTF-8', () => {
    // "导游" in GBK: B5 BC D3 CE
    const bytes = new Uint8Array([0x5b, 0x47, 0x5d, 0x20, 0xb5, 0xbc, 0xd3, 0xce]);
    expect(decodeFeedbackBytes(bytes.buffer)).toEqual({ text: '[G] 导游', encoding: 'gbk' });
  });
});
