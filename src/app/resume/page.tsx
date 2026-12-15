import { loadResume } from '@/lib/resume.server';
import InteractiveResume from './InteractiveResume';

export const metadata = {
  title: 'Resume',
  description: 'Maxwell Kendall, Staff Software Engineer: experience, skills, and impact.',
  alternates: { canonical: '/resume' },
};

export default async function ResumePage() {
  const resume = await loadResume();
  return <InteractiveResume resume={resume} />;
}
