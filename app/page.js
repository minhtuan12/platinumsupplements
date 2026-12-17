import fs from 'node:fs';
import path from 'node:path';
import StorefrontScripts from './storefront-scripts';
export default function Home() {
  const html = fs.readFileSync(path.join(process.cwd(), 'content/storefront.html'), 'utf8');
  return <><div style={{display: 'contents'}} dangerouslySetInnerHTML={{__html: html}} /><StorefrontScripts /></>;
}
