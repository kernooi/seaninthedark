import Link from "next/link";
export default function Missing() {
  return (
    <div className="wrap py-20">
      <h1>Page unavailable</h1>
      <Link className="btn" href="/gallery">
        Back to gallery
      </Link>
    </div>
  );
}
