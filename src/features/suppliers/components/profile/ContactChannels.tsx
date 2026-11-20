import { Mail, MessageCircle, MessagesSquare, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { SupplierContact } from '../../services/supplier.types';
import { telLink, zaloLink } from '../../utils/profile-views';

/** Nút kênh liên hệ: Gọi (tel:) · Zalo (zalo.me) · Email (mailto:) · WeChat (chép ID — không có liên kết web). */
export function ContactChannels({ contact }: { contact: SupplierContact }) {
  const zalo = contact.zalo ? zaloLink(contact.zalo) : null;
  const copyWechat = async () => {
    try {
      await navigator.clipboard.writeText(contact.wechat ?? '');
      toast.success(`Đã chép số điện thoại ${contact.wechat}`);
    } catch {
      toast.error('Chưa chép được — WeChat ID: ' + contact.wechat);
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      {contact.phone && (
        <Button asChild variant="outline" size="sm">
          <a href={telLink(contact.phone)} aria-label={`Gọi ${contact.name} ${contact.phone}`}>
            <Phone aria-hidden />
            Gọi
          </a>
        </Button>
      )}
      {zalo && (
        <Button asChild variant="outline" size="sm">
          <a href={zalo} target="_blank" rel="noreferrer" aria-label={`Nhắn Zalo ${contact.name}`}>
            <MessageCircle aria-hidden />
            Zalo
          </a>
        </Button>
      )}
      {contact.email && (
        <Button asChild variant="outline" size="sm">
          <a href={`mailto:${contact.email}`} aria-label={`Gửi email ${contact.name}`}>
            <Mail aria-hidden />
            Email
          </a>
        </Button>
      )}
      {contact.wechat && (
        <Button
          variant="outline"
          size="sm"
          onClick={copyWechat}
          aria-label={`Chép WeChat ID của ${contact.name}`}
        >
          <MessagesSquare aria-hidden />
          WeChat
        </Button>
      )}
    </div>
  );
}
