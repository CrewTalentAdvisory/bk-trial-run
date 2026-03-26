import './globals.css';

export const metadata = {
  title: 'Buildkite Engineering Trial Run',
  description: 'A gamified technical challenge for engineers curious about CI/CD problems at Buildkite.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
