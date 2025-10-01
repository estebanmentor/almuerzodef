
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

// Initialize Genkit with the Google AI plugin.
// In a managed environment like App Hosting, this plugin automatically
// uses Application Default Credentials and resolves secrets like GEMINI_API_KEY.
export const ai = genkit({
  plugins: [googleAI()],
});
