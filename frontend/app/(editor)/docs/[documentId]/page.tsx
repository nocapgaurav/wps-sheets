import { DocumentEditorScreen } from "./components/DocumentEditorScreen";

interface PageParams {
  params: Promise<{ documentId: string }>;
}

export default async function DocsEditorPage({ params }: PageParams) {
  const { documentId } = await params;
  return (
    <div className="flex h-screen flex-col bg-white">
      <DocumentEditorScreen documentId={documentId} />
    </div>
  );
}
