export interface ExternalDeliveryRequest {
  organisationId: string;
  recipientReference: string;
  templateId: string;
  correlationId: string;
}

export interface ExternalDeliveryResult {
  providerMessageId: string;
  acceptedAt: string;
}

export interface CommunicationProvider {
  deliver(request: ExternalDeliveryRequest): Promise<ExternalDeliveryResult>;
}

// Providers are intentionally not implemented in Stage 5. Implementations must
// receive secret handles server-side and must never accept credentials from a client.
