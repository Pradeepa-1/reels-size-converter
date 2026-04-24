import './globals.css';

export const metadata = {
  title: 'ReelsCvt — 16:9 to 9:16 Video Converter',
  description: 'Convert landscape videos to vertical reels instantly.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
