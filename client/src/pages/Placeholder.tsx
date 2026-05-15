interface PlaceholderProps {
  title: string;
  description: string;
}

export default function Placeholder({ title, description }: PlaceholderProps) {
  return (
    <div className="page-container">
      <h1 className="page-title">{title}</h1>
      <div className="card flex flex-col items-center justify-center py-16">
        <div className="text-4xl mb-4">🚧</div>
        <p className="text-gray-500 text-lg mb-2">{description}</p>
        <p className="text-gray-400 text-sm">此功能正在开发中，敬请期待...</p>
      </div>
    </div>
  );
}
