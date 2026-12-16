import type { ASRModelSize } from './asrModels';

export async function transcribeWithFallback<T>(
  selectedModel: ASRModelSize | 'cloud',
  runLocalTranscription: (model: ASRModelSize) => Promise<T>,
  runCloudTranscription: () => Promise<T>,
  onLocalFailure: (error: unknown) => void,
): Promise<T> {
  if (selectedModel === 'cloud') return runCloudTranscription();
  try {
    return await runLocalTranscription(selectedModel);
  } catch (error) {
    onLocalFailure(error);
    return runCloudTranscription();
  }
}
