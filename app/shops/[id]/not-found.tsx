import Link from "next/link";

export default function ShopNotFound() {
  return (
    <div className="space-y-3">
      <h1 className="text-3xl font-semibold">Shop not found</h1>
      <Link href="/" className="underline">
        Back to the list
      </Link>
    </div>
  );
}
