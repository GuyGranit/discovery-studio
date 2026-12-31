import { buildInfo } from "@/lib/build-info";

export function Footer() {
  return (
    <footer className="app-footer">
      v{buildInfo.version} &middot; {buildInfo.commit}
    </footer>
  );
}
