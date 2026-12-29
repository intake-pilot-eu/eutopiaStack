import type { Lang } from "./translations";

export type PolicySection = {
  title: string;
  /** Shown only once the matching service is connected in site-config.ts. */
  body: { text: string; list?: boolean; when?: "stripe" | "cal" }[];
};

export type Policy = {
  title: string;
  link: string;
  intro: string;
  updated: string;
  draft: string;
  missing: { legalName: string; address: string; nip: string };
  sections: PolicySection[];
};

/** {legalName}, {address}, {nip} and {email} are filled in by the page. */
export const policies: Record<Lang, Policy> = {
  en: {
    title: "Privacy policy",
    link: "Privacy policy",
    intro: "This policy explains what personal data we collect through this website, why we need it and what you can do about it.",
    updated: "Last updated: {date}",
    draft: "Draft. The highlighted company details still have to be added.",
    missing: { legalName: "registered company name missing", address: "registered address missing", nip: "NIP missing" },
    sections: [
      {
        title: "Who is responsible for your data",
        body: [
          { text: "The controller of your personal data is {legalName}, {address}, NIP {nip}, operating as Eutopia Stack (“we”). For anything related to your data, write to {email}." },
        ],
      },
      {
        title: "What we collect and why",
        body: [
          { text: "Order form: your name, email address, project brief, chosen package and extras, language and, if you provide them, company name and VAT number or NIP. We use this to prepare your sprint, send the payment details and issue invoices.", list: true },
          { text: "Call request: your name, email address, preferred time, project brief if you wrote one, the package shown in the quote builder and language. We use this to arrange and prepare the call.", list: true },
          { text: "Email: your address and whatever you write to us. We use this to reply.", list: true },
          { text: "Technical data: your IP address and basic information about your browser and visit, processed by our hosting provider to deliver the site and keep it secure.", list: true },
        ],
      },
      {
        title: "Legal basis",
        body: [
          { text: "Taking steps at your request before a contract, and performing the contract (Article 6(1)(b) GDPR).", list: true },
          { text: "Meeting legal obligations, mainly tax and accounting rules (Article 6(1)(c) GDPR).", list: true },
          { text: "Our legitimate interests: answering enquiries, working with people who represent a client company, keeping the site secure, and establishing or defending legal claims (Article 6(1)(f) GDPR).", list: true },
        ],
      },
      {
        title: "Who receives your data",
        body: [
          { text: "We do not sell your data. We share it only with providers who help us run the studio, and only as far as they need it:" },
          { text: "Netlify, Inc. (USA), which hosts this website and stores the forms you send. Form entries pass through Akismet, a spam filter.", list: true },
          { text: "Stripe, which processes your payment. We do not receive your full card details.", list: true, when: "stripe" },
          { text: "Cal.com, which handles call bookings.", list: true, when: "cal" },
          { text: "Our email and accounting providers.", list: true },
          { text: "Public authorities, where the law requires it.", list: true },
        ],
      },
      {
        title: "Transfers outside the European Economic Area",
        body: [
          { text: "Netlify is based in the United States, so your data may be processed there. Netlify takes part in the EU-U.S. Data Privacy Framework and also uses the European Commission's standard contractual clauses. Write to us if you would like more information about these safeguards." },
        ],
      },
      {
        title: "How long we keep it",
        body: [
          { text: "Enquiries and call requests that do not lead to an order: up to 12 months after our last contact.", list: true },
          { text: "Order and project data: for the length of our cooperation and until the limitation period for claims ends.", list: true },
          { text: "Invoices and tax records: as long as tax law requires, generally 5 years from the end of the calendar year in which the tax was due.", list: true },
        ],
      },
      {
        title: "Your rights",
        body: [
          { text: "You can ask us for access to your data, a copy of it, its correction, deletion or transfer, or a restriction on how we use it. You can also object to processing based on our legitimate interests. Write to {email}. We reply within one month." },
          { text: "You can complain to the Polish supervisory authority, the President of the Personal Data Protection Office (Prezes Urzędu Ochrony Danych Osobowych, ul. Stawki 2, 00-193 Warsaw, uodo.gov.pl), or to the authority in the EU country where you live or work." },
        ],
      },
      {
        title: "Do you have to give us your data",
        body: [
          { text: "No, but without the required fields we cannot prepare your order, arrange a call or issue an invoice. We do not make automated decisions about you and we do not build profiles." },
        ],
      },
      {
        title: "Cookies and browser storage",
        body: [
          { text: "This website sets no advertising or analytics cookies. When you choose a language or a light or dark theme, your browser remembers that choice in its local storage. The information stays on your device, and you can delete it in your browser settings." },
        ],
      },
      {
        title: "Changes to this policy",
        body: [{ text: "We update this policy when our services or the law change. The date at the top shows the latest version." }],
      },
    ],
  },
  pl: {
    title: "Polityka prywatności",
    link: "Polityka prywatności",
    intro: "Wyjaśniamy tu, jakie dane osobowe zbieramy przez tę stronę, po co są nam potrzebne i jakie masz prawa.",
    updated: "Ostatnia aktualizacja: {date}",
    draft: "Wersja robocza. Trzeba jeszcze uzupełnić wyróżnione dane firmy.",
    missing: { legalName: "brak nazwy rejestrowej firmy", address: "brak adresu siedziby", nip: "brak numeru NIP" },
    sections: [
      {
        title: "Kto odpowiada za Twoje dane",
        body: [
          { text: "Administratorem Twoich danych osobowych jest {legalName}, {address}, NIP {nip}, działająca pod marką Eutopia Stack („my”). W sprawach dotyczących danych pisz na adres {email}." },
        ],
      },
      {
        title: "Jakie dane zbieramy i po co",
        body: [
          { text: "Formularz zamówienia: imię i nazwisko, adres e-mail, opis projektu, wybrany pakiet i dodatki, język oraz, jeśli je podasz, nazwa firmy i numer VAT lub NIP. Używamy ich, aby przygotować sprint, przesłać dane do płatności i wystawić faktury.", list: true },
          { text: "Prośba o rozmowę: imię i nazwisko, adres e-mail, preferowany termin, opis projektu, jeśli go wpiszesz, pakiet widoczny w kalkulatorze i język. Używamy ich, aby umówić i przygotować rozmowę.", list: true },
          { text: "E-mail: Twój adres i treść wiadomości. Używamy ich, aby odpowiedzieć.", list: true },
          { text: "Dane techniczne: adres IP oraz podstawowe informacje o przeglądarce i wizycie. Przetwarza je nasz dostawca hostingu, aby wyświetlić stronę i dbać o jej bezpieczeństwo.", list: true },
        ],
      },
      {
        title: "Podstawa prawna",
        body: [
          { text: "Działania na Twoje żądanie przed zawarciem umowy oraz wykonanie umowy (art. 6 ust. 1 lit. b RODO).", list: true },
          { text: "Wypełnienie obowiązków prawnych, głównie podatkowych i księgowych (art. 6 ust. 1 lit. c RODO).", list: true },
          { text: "Nasz prawnie uzasadniony interes: odpowiadanie na zapytania, kontakt z osobami reprezentującymi klienta, bezpieczeństwo strony oraz ustalenie, dochodzenie lub obrona roszczeń (art. 6 ust. 1 lit. f RODO).", list: true },
        ],
      },
      {
        title: "Komu przekazujemy dane",
        body: [
          { text: "Nie sprzedajemy Twoich danych. Przekazujemy je tylko dostawcom, którzy pomagają nam prowadzić studio, i tylko w niezbędnym zakresie:" },
          { text: "Netlify, Inc. (USA), który hostuje tę stronę i przechowuje wysłane formularze. Zgłoszenia przechodzą przez filtr antyspamowy Akismet.", list: true },
          { text: "Stripe, który obsługuje płatność. Nie otrzymujemy pełnych danych Twojej karty.", list: true, when: "stripe" },
          { text: "Cal.com, który obsługuje rezerwację rozmów.", list: true, when: "cal" },
          { text: "Nasi dostawcy poczty e-mail i usług księgowych.", list: true },
          { text: "Organy publiczne, jeśli wymaga tego prawo.", list: true },
        ],
      },
      {
        title: "Przekazywanie danych poza Europejski Obszar Gospodarczy",
        body: [
          { text: "Netlify ma siedzibę w Stanach Zjednoczonych, więc Twoje dane mogą być tam przetwarzane. Netlify uczestniczy w programie Ramy ochrony danych UE–USA (Data Privacy Framework) i stosuje standardowe klauzule umowne Komisji Europejskiej. Napisz do nas, jeśli chcesz wiedzieć więcej o tych zabezpieczeniach." },
        ],
      },
      {
        title: "Jak długo przechowujemy dane",
        body: [
          { text: "Zapytania i prośby o rozmowę, które nie zakończyły się zamówieniem: do 12 miesięcy od ostatniego kontaktu.", list: true },
          { text: "Dane zamówienia i projektu: przez czas współpracy i do upływu okresu przedawnienia roszczeń.", list: true },
          { text: "Faktury i dokumenty podatkowe: tak długo, jak wymagają tego przepisy, co do zasady 5 lat od końca roku kalendarzowego, w którym upłynął termin płatności podatku.", list: true },
        ],
      },
      {
        title: "Twoje prawa",
        body: [
          { text: "Możesz zażądać dostępu do swoich danych, ich kopii, sprostowania, usunięcia, przeniesienia lub ograniczenia przetwarzania. Możesz też wnieść sprzeciw wobec przetwarzania opartego na naszym prawnie uzasadnionym interesie. Napisz na adres {email}. Odpowiadamy w ciągu miesiąca." },
          { text: "Masz prawo wnieść skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa, uodo.gov.pl) lub do organu w kraju UE, w którym mieszkasz lub pracujesz." },
        ],
      },
      {
        title: "Czy musisz podawać dane",
        body: [
          { text: "Nie, ale bez wymaganych pól nie przygotujemy zamówienia, nie umówimy rozmowy ani nie wystawimy faktury. Nie podejmujemy wobec Ciebie zautomatyzowanych decyzji i nie tworzymy profili." },
        ],
      },
      {
        title: "Pliki cookie i pamięć przeglądarki",
        body: [
          { text: "Ta strona nie używa reklamowych ani analitycznych plików cookie. Gdy wybierzesz język albo jasny lub ciemny motyw, przeglądarka zapamięta ten wybór w pamięci lokalnej. Informacja zostaje na Twoim urządzeniu i możesz ją usunąć w ustawieniach przeglądarki." },
        ],
      },
      {
        title: "Zmiany w polityce",
        body: [{ text: "Aktualizujemy ten dokument, gdy zmieniają się nasze usługi lub przepisy. Data na górze strony wskazuje najnowszą wersję." }],
      },
    ],
  },
  fr: {
    title: "Politique de confidentialité",
    link: "Confidentialité",
    intro: "Cette politique explique quelles données personnelles nous recueillons sur ce site, pourquoi nous en avons besoin et quels sont vos droits.",
    updated: "Dernière mise à jour\u00a0: {date}",
    draft: "Version provisoire. Les informations surlignées sur l'entreprise restent à compléter.",
    missing: { legalName: "raison sociale manquante", address: "adresse du siège manquante", nip: "NIP manquant" },
    sections: [
      {
        title: "Qui est responsable de vos données",
        body: [
          { text: "Le responsable du traitement est {legalName}, {address}, NIP {nip}, exerçant sous le nom Eutopia Stack («\u00a0nous\u00a0»). Pour toute question sur vos données, écrivez à {email}." },
        ],
      },
      {
        title: "Ce que nous recueillons et pourquoi",
        body: [
          { text: "Formulaire de commande\u00a0: votre nom, votre adresse e-mail, la description du projet, la formule et les options choisies, la langue et, si vous les indiquez, le nom de votre entreprise et son numéro de TVA ou NIP. Nous les utilisons pour préparer votre sprint, envoyer les informations de paiement et établir les factures.", list: true },
          { text: "Demande d'appel\u00a0: votre nom, votre adresse e-mail, l'horaire souhaité, la description du projet si vous l'avez remplie, la formule affichée dans le devis et la langue. Nous les utilisons pour organiser et préparer l'appel.", list: true },
          { text: "E-mail\u00a0: votre adresse et le contenu de votre message. Nous les utilisons pour vous répondre.", list: true },
          { text: "Données techniques\u00a0: votre adresse IP et des informations de base sur votre navigateur et votre visite, traitées par notre hébergeur pour afficher le site et assurer sa sécurité.", list: true },
        ],
      },
      {
        title: "Base juridique",
        body: [
          { text: "Les mesures prises à votre demande avant un contrat et l'exécution du contrat (article 6, paragraphe 1, point b) du RGPD).", list: true },
          { text: "Le respect de nos obligations légales, surtout fiscales et comptables (article 6, paragraphe 1, point c) du RGPD).", list: true },
          { text: "Nos intérêts légitimes\u00a0: répondre aux demandes, échanger avec les représentants d'une entreprise cliente, sécuriser le site et constater, exercer ou défendre des droits en justice (article 6, paragraphe 1, point f) du RGPD).", list: true },
        ],
      },
      {
        title: "Qui reçoit vos données",
        body: [
          { text: "Nous ne vendons pas vos données. Nous les partageons uniquement avec les prestataires qui nous aident à faire fonctionner le studio, et dans la seule mesure nécessaire\u00a0:" },
          { text: "Netlify, Inc. (États-Unis), qui héberge ce site et conserve les formulaires envoyés. Les envois passent par Akismet, un filtre antispam.", list: true },
          { text: "Stripe, qui traite votre paiement. Nous ne recevons pas les données complètes de votre carte.", list: true, when: "stripe" },
          { text: "Cal.com, qui gère la réservation des appels.", list: true, when: "cal" },
          { text: "Nos prestataires de messagerie et de comptabilité.", list: true },
          { text: "Les autorités publiques, lorsque la loi l'exige.", list: true },
        ],
      },
      {
        title: "Transferts hors de l'Espace économique européen",
        body: [
          { text: "Netlify est établie aux États-Unis, où vos données peuvent donc être traitées. Netlify participe au cadre de protection des données UE–États-Unis (Data Privacy Framework) et applique aussi les clauses contractuelles types de la Commission européenne. Écrivez-nous pour en savoir plus sur ces garanties." },
        ],
      },
      {
        title: "Durée de conservation",
        body: [
          { text: "Demandes et appels qui n'aboutissent pas à une commande\u00a0: jusqu'à 12 mois après notre dernier échange.", list: true },
          { text: "Données de commande et de projet\u00a0: pendant notre collaboration, puis jusqu'à la fin du délai de prescription.", list: true },
          { text: "Factures et documents fiscaux\u00a0: aussi longtemps que la loi fiscale polonaise l'exige, en principe 5 ans à compter de la fin de l'année civile où l'impôt était dû.", list: true },
        ],
      },
      {
        title: "Vos droits",
        body: [
          { text: "Vous pouvez demander l'accès à vos données, leur copie, leur rectification, leur effacement, leur portabilité ou la limitation de leur traitement. Vous pouvez aussi vous opposer aux traitements fondés sur nos intérêts légitimes. Écrivez à {email}. Nous répondons dans un délai d'un mois." },
          { text: "Vous pouvez introduire une réclamation auprès de l'autorité polonaise, le président de l'Office de protection des données personnelles (Prezes Urzędu Ochrony Danych Osobowych, ul. Stawki 2, 00-193 Varsovie, uodo.gov.pl), ou auprès de l'autorité du pays de l'UE où vous vivez ou travaillez." },
        ],
      },
      {
        title: "Devez-vous fournir vos données",
        body: [
          { text: "Non, mais sans les champs obligatoires, nous ne pouvons ni préparer votre commande, ni organiser un appel, ni établir une facture. Nous ne prenons aucune décision automatisée à votre sujet et ne créons pas de profils." },
        ],
      },
      {
        title: "Cookies et stockage du navigateur",
        body: [
          { text: "Ce site ne dépose aucun cookie publicitaire ou analytique. Lorsque vous choisissez une langue ou un thème clair ou sombre, votre navigateur mémorise ce choix dans son stockage local. L'information reste sur votre appareil et vous pouvez l'effacer dans les réglages du navigateur." },
        ],
      },
      {
        title: "Modifications",
        body: [{ text: "Nous mettons cette politique à jour lorsque nos services ou la loi changent. La date en haut de page indique la dernière version." }],
      },
    ],
  },
  de: {
    title: "Datenschutzerklärung",
    link: "Datenschutz",
    intro: "Hier erklären wir, welche personenbezogenen Daten wir über diese Website erheben, wofür wir sie brauchen und welche Rechte Sie haben.",
    updated: "Stand: {date}",
    draft: "Entwurf. Die markierten Unternehmensangaben müssen noch ergänzt werden.",
    missing: { legalName: "eingetragener Firmenname fehlt", address: "Geschäftsadresse fehlt", nip: "NIP fehlt" },
    sections: [
      {
        title: "Wer für Ihre Daten verantwortlich ist",
        body: [
          { text: "Verantwortlich für die Verarbeitung ist {legalName}, {address}, NIP {nip}, tätig unter dem Namen Eutopia Stack („wir“). Bei Fragen zu Ihren Daten schreiben Sie an {email}." },
        ],
      },
      {
        title: "Welche Daten wir erheben und wofür",
        body: [
          { text: "Bestellformular: Name, E-Mail-Adresse, Projektbeschreibung, gewähltes Paket und Extras, Sprache sowie, falls angegeben, Firmenname und USt-IdNr. oder NIP. Damit bereiten wir Ihren Sprint vor, senden die Zahlungsinformationen und stellen Rechnungen aus.", list: true },
          { text: "Gesprächsanfrage: Name, E-Mail-Adresse, Wunschtermin, Projektbeschreibung, falls ausgefüllt, das im Preisrechner angezeigte Paket und Sprache. Damit vereinbaren wir das Gespräch und bereiten es vor.", list: true },
          { text: "E-Mail: Ihre Adresse und der Inhalt Ihrer Nachricht. Damit antworten wir Ihnen.", list: true },
          { text: "Technische Daten: Ihre IP-Adresse und grundlegende Angaben zu Browser und Besuch. Unser Hosting-Anbieter verarbeitet sie, um die Website auszuliefern und zu schützen.", list: true },
        ],
      },
      {
        title: "Rechtsgrundlagen",
        body: [
          { text: "Vorvertragliche Maßnahmen auf Ihre Anfrage und Erfüllung des Vertrags (Art. 6 Abs. 1 lit. b DSGVO).", list: true },
          { text: "Erfüllung rechtlicher Pflichten, vor allem aus dem Steuer- und Buchhaltungsrecht (Art. 6 Abs. 1 lit. c DSGVO).", list: true },
          { text: "Unsere berechtigten Interessen: Anfragen beantworten, mit Ansprechpersonen von Kundenunternehmen zusammenarbeiten, die Website schützen und Rechtsansprüche geltend machen oder abwehren (Art. 6 Abs. 1 lit. f DSGVO).", list: true },
        ],
      },
      {
        title: "Wer Ihre Daten erhält",
        body: [
          { text: "Wir verkaufen Ihre Daten nicht. Wir geben sie nur an Dienstleister weiter, die uns beim Betrieb des Studios unterstützen, und nur im nötigen Umfang:" },
          { text: "Netlify, Inc. (USA) hostet diese Website und speichert gesendete Formulare. Die Einträge durchlaufen den Spamfilter Akismet.", list: true },
          { text: "Stripe wickelt Ihre Zahlung ab. Ihre vollständigen Kartendaten erhalten wir nicht.", list: true, when: "stripe" },
          { text: "Cal.com verwaltet die Buchung von Gesprächen.", list: true, when: "cal" },
          { text: "Unsere Dienstleister für E-Mail und Buchhaltung.", list: true },
          { text: "Behörden, sofern das Gesetz es verlangt.", list: true },
        ],
      },
      {
        title: "Übermittlung außerhalb des Europäischen Wirtschaftsraums",
        body: [
          { text: "Netlify hat seinen Sitz in den USA, daher können Ihre Daten dort verarbeitet werden. Netlify nimmt am EU-U.S. Data Privacy Framework teil und verwendet zusätzlich die Standardvertragsklauseln der Europäischen Kommission. Schreiben Sie uns, wenn Sie mehr über diese Garantien wissen möchten." },
        ],
      },
      {
        title: "Wie lange wir Daten speichern",
        body: [
          { text: "Anfragen und Gesprächswünsche ohne Auftrag: bis zu 12 Monate nach dem letzten Kontakt.", list: true },
          { text: "Auftrags- und Projektdaten: für die Dauer der Zusammenarbeit und bis zum Ablauf der Verjährungsfrist.", list: true },
          { text: "Rechnungen und Steuerunterlagen: so lange, wie es das polnische Steuerrecht verlangt, in der Regel 5 Jahre ab Ende des Kalenderjahres, in dem die Steuer fällig war.", list: true },
        ],
      },
      {
        title: "Ihre Rechte",
        body: [
          { text: "Sie können Auskunft über Ihre Daten, eine Kopie, Berichtigung, Löschung, Übertragung oder die Einschränkung der Verarbeitung verlangen. Außerdem können Sie der Verarbeitung auf Grundlage unserer berechtigten Interessen widersprechen. Schreiben Sie an {email}. Wir antworten innerhalb eines Monats." },
          { text: "Sie können sich bei der polnischen Aufsichtsbehörde beschweren, dem Präsidenten des Amtes für den Schutz personenbezogener Daten (Prezes Urzędu Ochrony Danych Osobowych, ul. Stawki 2, 00-193 Warschau, uodo.gov.pl), oder bei der Behörde des EU-Landes, in dem Sie leben oder arbeiten." },
        ],
      },
      {
        title: "Müssen Sie Daten angeben",
        body: [
          { text: "Nein. Ohne die Pflichtfelder können wir aber weder Ihren Auftrag vorbereiten noch ein Gespräch vereinbaren oder eine Rechnung ausstellen. Wir treffen keine automatisierten Entscheidungen über Sie und erstellen keine Profile." },
        ],
      },
      {
        title: "Cookies und Browserspeicher",
        body: [
          { text: "Diese Website setzt keine Werbe- oder Analyse-Cookies. Wenn Sie eine Sprache oder das helle oder dunkle Design wählen, merkt sich Ihr Browser das im lokalen Speicher. Die Angabe bleibt auf Ihrem Gerät und lässt sich in den Browsereinstellungen löschen." },
        ],
      },
      {
        title: "Änderungen",
        body: [{ text: "Wir passen diese Erklärung an, wenn sich unsere Leistungen oder die Rechtslage ändern. Das Datum oben zeigt den aktuellen Stand." }],
      },
    ],
  },
};
