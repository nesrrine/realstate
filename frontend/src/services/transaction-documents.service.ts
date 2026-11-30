import apiClient from "@/lib/api-client";

export interface TransactionDocument {
  id: string;
  transactionId: string;
  stepId?: string | null;
  title: string;
  description?: string | null;
  url: string;
  storageKey: string;
  size?: number | null;
  mimeType?: string | null;
  originalName?: string | null;
  category?: string | null;
  createdAt: string;
}

export interface UploadTransactionDocumentDto {
  transactionId: string;
  stepId?: string;
  title: string;
  description?: string;
  category?: string;
}

export const transactionDocumentsService = {
  async getAllByTransaction(
    transactionId: string,
  ): Promise<TransactionDocument[]> {
    const { data } = await apiClient.get(
      `/transactions/${transactionId}/documents`,
    );
    return data;
  },

  async upload(
    transactionId: string,
    file: File,
    dto: { title: string; description?: string; stepId?: string; category?: string },
  ): Promise<TransactionDocument> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", dto.title);
    if (dto.description) formData.append("description", dto.description);
    if (dto.stepId) formData.append("stepId", dto.stepId);
    if (dto.category) formData.append("category", dto.category);

    const { data } = await apiClient.post(
      `/transactions/${transactionId}/documents`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/transactions/documents/${id}`);
  },

  async download(id: string): Promise<Blob> {
    const { data } = await apiClient.get(
      `/transactions/documents/${id}/download`,
      {
        responseType: "blob",
      },
    );
    return data;
  },
};
