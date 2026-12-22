import Link from 'next/link';
import { siteConfig } from '@/config/site';

/**
 * Tells visitors which address is the real one. The old domain will leave our hands, and whoever registers it
 * next could put up a copy that asks for a wallet. It scrolls away with the page; the header then sticks.
 */
export function AddressNotice() {
  return (
    <aside
      aria-label="Official address"
      className="relative z-50 bg-yellow px-5 py-2.5 text-center text-[13px] leading-[1.45] text-dark"
    >
      <p className="mx-auto max-w-[340px] text-balance md:max-w-none">
        <strong className="font-semibold">Verora now lives only at {new URL(siteConfig.url).host}.</strong>{' '}
        {siteConfig.retiredDomain} is being retired, so never connect a wallet there.{' '}
        <Link href="/docs/security#official-address" className="underline underline-offset-2 hover:no-underline">
          Check the address
        </Link>
      </p>
    </aside>
  );
}
