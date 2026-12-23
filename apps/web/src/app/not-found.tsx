import NotFound from './(shop)/not-found';
import { ShopShell } from './shop-shell';

/** For addresses that match no page at all, and so no layout either. */
export default function UnknownPage() {
  return (
    <ShopShell>
      <NotFound />
    </ShopShell>
  );
}
