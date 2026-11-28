import { parseHash, toHash } from "./route";
export function useRouter() {
  return {
    push: (p: string) => { location.hash = toHash(p); window.scrollTo(0, 0); },
    replace: (p: string) => { location.replace(toHash(p)); },
    back: () => history.back(),
    refresh: () => {},
    prefetch: () => {},
  };
}
export function useParams<T>() { return { id: parseHash().id } as T; }
export function usePathname() { return location.hash; }
export function useSearchParams() { return new URLSearchParams(); }
