import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Award, BookOpen, Hand, UserRound } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { SoundProvider, SoundToggle } from "@/components/Sound";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sinale | Aprenda Libras",
  description: "Aprenda Libras com lições curtas e pratique com sua câmera.",
};

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return <html lang="pt-BR"><body><SoundProvider>
    <a className="skip" href="#conteudo">Pular para o conteúdo</a>
    <header className="top"><div className="shell top-inner">
      <Link href="/" className="brand"><span><Hand size={23} /></span>sinale<span className="brand-dot">.</span></Link>
      <nav aria-label="Principal">
        <Link href="/"><BookOpen size={18} /> Trilha</Link>
        {user ? <Link href="/perfil"><UserRound size={18} /> Perfil</Link> : <Link href="/conta"><UserRound size={18} /> Entrar</Link>}
        {user && <Link href="/perfil#conquistas" className="nav-achievements"><Award size={18} /> Conquistas</Link>}
        <SoundToggle />
      </nav>
    </div></header>
    <main id="conteudo" className="shell">{children}</main>
    <footer className="shell footer"><strong>Sinale</strong><span>Aprendizado gratuito de Libras</span></footer>
  </SoundProvider></body></html>;
}
