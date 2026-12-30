import { request } from '@minirag/api-client';

/** Answers from the files of the project. Each question stands alone. */
export async function askQuestion(projectId: number, text: string): Promise<string> {
  const { answer } = await request<{ answer: string }>(`/nlp/index/answer/${projectId}`, {
    method: 'POST',
    json: { text },
  });
  return answer;
}
