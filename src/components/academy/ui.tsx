import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { images } from "@/lib/academy/catalog";
export function Action({ name, id, label, children }: { name: string; id?: string; label: string; children?: React.ReactNode }) {
  return (
    <form method="post" action="/api/academy" className="flex flex-wrap gap-3 items-end">
      <input type="hidden" name="action" value={name} />
      {id && <input type="hidden" name="id" value={id} />}
      {children}
      <button className="cta">{label}</button>
    </form>
  );
}
export function Tile({ href, photo, title, caption }: { href: string; photo: number; title: string; caption: string }) {
  return (
    <Link prefetch={false} className="group block" href={href}>
      <div className="aspect-[1.95] overflow-hidden rounded-md">
        <Image
          src={images[photo]}
          width={650}
          height={340}
          sizes="(max-width:700px) 94vw, 380px"
          alt=""
          className="h-full w-full object-cover motion-safe:transition-transform group-hover:scale-105"
        />
      </div>
      <h3 className="flex justify-between mt-4">
        {title}
        <ArrowUpRight aria-hidden className="text-brand shrink-0" />
      </h3>
      <p>{caption}</p>
    </Link>
  );
}
