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
        body: 'BarberBooking platformu kapsamında ad, soyad, e-posta adresi, telefon numarası, konum ve randevu geçmişi verileriniz; online randevu oluşturulması, salon ve personel eşleştirmesi, hatırlatma bildirimlerinin iletilmesi ve platform güvenliğinin sağlanması amaçlarıyla işlenmektedir.',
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
    subtitle: 'BarberBooking Müşteri ve İşletme Kullanım Şartları',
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

      <div className="rounded-[24px] border border-slate-200/80 bg-white/95 p-8 shadow-sm dark:border-white/10 dark:bg-slate-900/80">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            {type === 'terms' ? <FileText className="h-5 w-5" /> : <Shield className="h-5 w-5" />}
          </div>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-slate-900 dark:text-white">
              {doc.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{doc.subtitle}</p>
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
