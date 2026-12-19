// One recorded email on the admin Emails page (D-195). `link` is filled only for roles with "outbox.secrets".
export interface OutboxRow { id: number; createdAt: Date; toEmail: string; subject: string; body: string; kind: string; hasLink: boolean; link: string | null }
