import "./globals.css";
import Nav from "@/components/Nav";

export const metadata = {
  title: "Wardrobe",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Wardrobe", statusBarStyle: "default" },
};
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f4f1ec" };

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB">
      <body>
        <main>{children}</main>
        <Nav />
      </body>
    </html>
  );
}
