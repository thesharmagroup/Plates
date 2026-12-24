import { Link } from 'react-router';
import { Empty } from '../components/bits';
export default function NotFound() {
  document.title = 'Not found | Filthy Dishes';
  return <section className="in pg"><p className="eb">Page not found</p><h1 className="pt">That page has gone to a good home</h1><Empty t="" p="The link may be old, or the dish may have been removed."><Link className="btn" to="/shop">Shop all dishes</Link></Empty></section>;
}
