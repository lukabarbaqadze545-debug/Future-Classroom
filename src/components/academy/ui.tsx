import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export function Tile({
  href,
  photo,
  title,
  caption,
  eager,
}: {
  href: string;
  photo: string;
  title: string;
  caption: string;
  eager: boolean;
}) {
  return (
    <Link prefetch={false} className="group block ac-course" href={href}>
      <div className="aspect-[1.95] bg-muted overflow-hidden rounded-md">
        <Image
          src={photo}
          loading={eager ? "eager" : "lazy"}
          unoptimized
          width={760}
          height={450}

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
