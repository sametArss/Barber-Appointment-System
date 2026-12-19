import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText, Shield } from 'lucide-react';

interface LegalPageProps {
  type: 'kvkk' | 'privacy' | 'terms';
}

const CONTENT: Record<
  LegalPageProps['type'],
  { title: string; subtitle: string; sections: { heading: string; body: string }[] }
> = {
  kvkk: {
    title: 'KVKK Aydınlatma Metni',
    subtitle: '6698 Sayılı Kişisel Verilerin Korunması Kanunu Kapsamında Bilgilendirme',
    sections: [
      {
        heading: '1. Veri Sorumlusu ve İşleme Amacı',
        body: 'MakasStudio platformu kapsamında ad, soyad, e-posta adresi, telefon numarası, konum ve randevu geçmişi verileriniz; online randevu oluşturulması, salon ve uzman eşleştirmesi, hatırlatma bildirimlerinin iletilmesi ve platform güvenliğinin sağlanması amaçlarıyla işlenmektedir.',
      },
      {
        heading: '2. Verilerin Aktarılması',
        body: 'Randevu oluşturduğunuzda yalnızca seçtiğiniz berber/salon işletmesi ve ilgili personel ile randevu hizmeti için gerekli iletişim ve randevu bilgileri paylaşılır. Kişisel verileriniz üçüncü taraflara pazarlama amacıyla satılmaz.',
      },
      {
        heading: '3. İlgili Kişinin Hakları',
        body: 'KVKK Madde 11 kapsamında kişisel verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini veya silinmesini talep etme haklarına sahipsiniz.',
      },
    ],
  },
  privacy: {
    title: 'Gizlilik Politikası',
    subtitle: 'Veri Güvenliği, Çerezler ve Oturum Yönetimi',
    sections: [
      {
        heading: '1. Şifreleme ve Güvenlik',
        body: 'Hesap şifreleriniz tek yönlü kriptografik özetleme (PBKDF2-SHA512) ile saklanır. Oturum belirteçleri çıkış ve şifre değişikliğinde sunucu tarafında anında geçersiz kılınır.',
      },
      {
        heading: '2. Konum Verileri',
        body: 'Yakınınızdaki salonları listelemek için tarayıcı konum izni talep edilir; konum paylaşımı tamamen isteğe bağlıdır ve yalnızca arama sırasında kullanılır.',
      },
    ],
  },
  terms: {
    title: 'Kullanım Koşulları',
    subtitle: 'MakasStudio Müşteri ve İşletme Kullanım Şartları',
    sections: [
      {
        heading: '1. Randevu ve İptal Politikası',
        body: 'Oluşturulan randevular, başlangıç saatinden en geç 2 saat öncesine kadar platform üzerinden iptal edilebilir. Randevuya mazeretsiz katılım sağlamama (No-Show) durumlarında işletme bazlı ceza puanı uygulanabilir.',
      },
      {
        heading: '2. İşletme Sorumlulukları',
        body: 'Platforma kayıtlı salonlar; sundukları hizmetlerin fiyat, süre ve çalışma saatlerinin doğruluğundan ve hizmet kalitesinden sorumludur.',
      },
    ],
  },
};

export const LegalPage: React.FC<LegalPageProps> = ({ type }) => {
  const doc = CONTENT[type];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:text-amber-700 dark:text-amber-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Ana Sayfaya Dön
      </Link>

      <div className="rounded-[12px] border border-[#E4E4E7] bg-[#FFFFFF] p-8 dark:border-zinc-800 dark:bg-[#141417]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E4E4E7] bg-[#FAF9F6] text-[#C87D55] dark:border-zinc-800 dark:bg-zinc-900">
            {type === 'terms' ? <FileText className="h-5 w-5" /> : <Shield className="h-5 w-5" />}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#18181B] dark:text-[#FAF9F6]">
              {doc.title}
            </h1>
            <p className="text-xs text-[#71717A] dark:text-zinc-400">{doc.subtitle}</p>
          </div>
        </div>

        <div className="mt-8 space-y-6">
          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {section.heading}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
