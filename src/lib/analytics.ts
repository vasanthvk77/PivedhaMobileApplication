import { WEB_URL } from '../config';
import { apiPost } from './api';

/** Fire and forget: tracking must never get in the student's way. Feeds streak, study time and "Continue learning". */
export function track(type: 'pageView' | 'viewContent' | 'viewPdf', path: string) {
  apiPost('/api/analytics/track', { type, url: WEB_URL + path }).catch(() => {});
}
