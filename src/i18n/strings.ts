/*
 * Menu and button words. One line per English string, then the other languages in the order of LANGS (after English).
 * Anything not listed stays in English.
 */
export const LANGS = [
  ['en', 'English'], ['el', 'Ελληνικά'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pt', 'Português'], ['nl', 'Nederlands'],
  ['pl', 'Polski'], ['tr', 'Türkçe'], ['ru', 'Русский'], ['ar', 'العربية'], ['zh', '中文'], ['ja', '日本語'], ['ko', '한국어'], ['hi', 'हिन्दी'],
] as const;

export const TABLE = `
Home|Αρχική|Inicio|Accueil|Start|Home|Início|Home|Start|Ana sayfa|Главная|الرئيسية|首页|ホーム|홈|होम
Scores|Σκορ|Marcadores|Scores|Ergebnisse|Risultati|Placares|Uitslagen|Wyniki|Skorlar|Счёт|النتائج|比分|スコア|스코어|स्कोर
Search|Αναζήτηση|Buscar|Recherche|Suche|Cerca|Buscar|Zoeken|Szukaj|Ara|Поиск|بحث|搜索|検索|검색|खोज
News|Νέα|Noticias|Actus|News|Notizie|Notícias|Nieuws|Wiadomości|Haberler|Новости|الأخبار|新闻|ニュース|뉴스|समाचार
Profile|Προφίλ|Perfil|Profil|Profil|Profilo|Perfil|Profiel|Profil|Profil|Профиль|الملف|我的|プロフィール|프로필|प्रोफ़ाइल
Settings|Ρυθμίσεις|Ajustes|Réglages|Einstellungen|Impostazioni|Definições|Instellingen|Ustawienia|Ayarlar|Настройки|الإعدادات|设置|設定|설정|सेटिंग्स
Following|Ακολουθείς|Siguiendo|Suivis|Gefolgt|Seguiti|A seguir|Gevolgd|Obserwowane|Takip|Подписки|المتابَعة|关注|フォロー中|팔로잉|फ़ॉलो
Appearance|Εμφάνιση|Apariencia|Apparence|Darstellung|Aspetto|Aparência|Weergave|Wygląd|Görünüm|Оформление|المظهر|外观|外観|화면|रूप
Card styles|Στυλ καρτών|Estilo de tarjetas|Style des cartes|Kartenstile|Stile schede|Estilo dos cartões|Kaartstijlen|Style kart|Kart stilleri|Стили карточек|أنماط البطاقات|卡片样式|カードの見た目|카드 스타일|कार्ड शैली
Animations|Κινήσεις|Animaciones|Animations|Animationen|Animazioni|Animações|Animaties|Animacje|Animasyonlar|Анимации|الحركات|动画|アニメーション|애니메이션|एनिमेशन
Layouts|Διατάξεις|Diseños|Dispositions|Layouts|Layout|Layouts|Indelingen|Układy|Düzenler|Макеты|التخطيط|布局|レイアウト|레이아웃|लेआउट
Presets|Προεπιλογές|Ajustes guardados|Préréglages|Vorlagen|Preset|Predefinições|Voorinstellingen|Presety|Hazır ayarlar|Пресеты|الإعدادات المحفوظة|预设|プリセット|프리셋|प्रीसेट
Notifications|Ειδοποιήσεις|Notificaciones|Notifications|Mitteilungen|Notifiche|Notificações|Meldingen|Powiadomienia|Bildirimler|Уведомления|الإشعارات|通知|通知|알림|सूचनाएँ
Data and backup|Δεδομένα και αντίγραφα|Datos y copia|Données et sauvegarde|Daten und Backup|Dati e backup|Dados e cópia|Gegevens en back-up|Dane i kopia|Veri ve yedek|Данные и копия|البيانات والنسخ|数据与备份|データとバックアップ|데이터 및 백업|डेटा और बैकअप
About and updates|Σχετικά και ενημερώσεις|Información y actualizaciones|À propos et mises à jour|Info und Updates|Info e aggiornamenti|Sobre e atualizações|Info en updates|Informacje i aktualizacje|Hakkında ve güncellemeler|О приложении|حول والتحديثات|关于与更新|情報と更新|정보 및 업데이트|जानकारी और अपडेट
Language|Γλώσσα|Idioma|Langue|Sprache|Lingua|Idioma|Taal|Język|Dil|Язык|اللغة|语言|言語|언어|भाषा
Football|Ποδόσφαιρο|Fútbol|Football|Fußball|Calcio|Futebol|Voetbal|Piłka nożna|Futbol|Футбол|كرة القدم|足球|サッカー|축구|फ़ुटबॉल
Basketball|Μπάσκετ|Baloncesto|Basket|Basketball|Basket|Basquetebol|Basketbal|Koszykówka|Basketbol|Баскетбол|كرة السلة|篮球|バスケ|농구|बास्केटबॉल
Tennis|Τένις|Tenis|Tennis|Tennis|Tennis|Ténis|Tennis|Tenis|Tenis|Теннис|التنس|网球|テニス|테니스|टेनिस
Table|Βαθμολογία|Clasificación|Classement|Tabelle|Classifica|Classificação|Stand|Tabela|Puan durumu|Таблица|الترتيب|积分榜|順位表|순위|तालिका
Fixtures|Πρόγραμμα|Calendario|Calendrier|Spielplan|Calendario|Calendário|Programma|Terminarz|Fikstür|Расписание|المباريات|赛程|日程|일정|कार्यक्रम
Results|Αποτελέσματα|Resultados|Résultats|Resultate|Risultati|Resultados|Resultaten|Rezultaty|Sonuçlar|Результаты|النتائج|赛果|結果|결과|परिणाम
Scorers|Σκόρερ|Goleadores|Buteurs|Torschützen|Marcatori|Marcadores|Topscorers|Strzelcy|Golcüler|Бомбардиры|الهدافون|射手榜|得点者|득점|गोल करने वाले
Assists|Ασίστ|Asistencias|Passes décisives|Vorlagen|Assist|Assistências|Assists|Asysty|Asistler|Передачи|التمريرات الحاسمة|助攻|アシスト|도움|असिस्ट
Standings|Βαθμολογία|Clasificación|Classement|Tabelle|Classifica|Classificação|Stand|Tabela|Sıralama|Положение|الترتيب|排名|順位|순위|स्थिति
Matches|Αγώνες|Partidos|Matchs|Spiele|Partite|Jogos|Wedstrijden|Mecze|Maçlar|Матчи|المباريات|比赛|試合|경기|मैच
Rankings|Κατάταξη|Ranking|Classement|Rangliste|Ranking|Ranking|Ranglijst|Ranking|Sıralama|Рейтинг|التصنيف|排名|ランキング|랭킹|रैंकिंग
Summary|Σύνοψη|Resumen|Résumé|Überblick|Riepilogo|Resumo|Overzicht|Skrót|Özet|Обзор|الملخص|概况|概要|요약|सारांश
Lineups|Συνθέσεις|Alineaciones|Compositions|Aufstellungen|Formazioni|Escalações|Opstellingen|Składy|Kadrolar|Составы|التشكيلة|阵容|メンバー|라인업|लाइनअप
Stats|Στατιστικά|Estadísticas|Statistiques|Statistiken|Statistiche|Estatísticas|Statistieken|Statystyki|İstatistik|Статистика|الإحصائيات|数据|スタッツ|기록|आँकड़े
Commentary|Περιγραφή|Narración|Commentaire|Liveticker|Cronaca|Narração|Commentaar|Relacja|Anlatım|Трансляция|التعليق|文字直播|実況|중계|कमेंट्री
Odds|Αποδόσεις|Cuotas|Cotes|Quoten|Quote|Odds|Quoteringen|Kursy|Oranlar|Коэффициенты|الاحتمالات|赔率|オッズ|배당|ऑड्स
Timeline|Χρονολόγιο|Cronología|Chronologie|Verlauf|Cronologia|Linha do tempo|Tijdlijn|Przebieg|Zaman akışı|Хронология|الأحداث|时间线|タイムライン|타임라인|घटनाक्रम
Overview|Επισκόπηση|Resumen|Aperçu|Übersicht|Panoramica|Visão geral|Overzicht|Przegląd|Genel bakış|Обзор|نظرة عامة|概览|概要|개요|अवलोकन
Trophies|Τρόπαια|Trofeos|Trophées|Titel|Trofei|Troféus|Prijzen|Trofea|Kupalar|Трофеи|البطولات|荣誉|タイトル|우승|ट्रॉफ़ी
Season stats|Στατιστικά σεζόν|Estadísticas de la temporada|Stats de la saison|Saisonwerte|Statistiche stagionali|Estatísticas da época|Seizoenscijfers|Statystyki sezonu|Sezon istatistikleri|Статистика сезона|إحصائيات الموسم|赛季数据|シーズン成績|시즌 기록|सीज़न आँकड़े
Career clubs|Ομάδες καριέρας|Clubes|Clubs|Stationen|Squadre|Clubes|Clubs|Kluby|Kulüpler|Клубы|الأندية|效力球队|所属クラブ|소속팀|क्लब
About|Πληροφορίες|Datos|Infos|Infos|Info|Sobre|Info|Informacje|Bilgi|О игроке|معلومات|资料|情報|정보|परिचय
Season|Σεζόν|Temporada|Saison|Saison|Stagione|Época|Seizoen|Sezon|Sezon|Сезон|الموسم|赛季|シーズン|시즌|सीज़न
All|Όλα|Todos|Tous|Alle|Tutti|Todos|Alle|Wszystkie|Tümü|Все|الكل|全部|すべて|전체|सभी
Discover|Ανακάλυψε|Descubre|Découvrir|Entdecken|Scopri|Descobrir|Ontdek|Odkrywaj|Keşfet|Интересное|اكتشف|发现|見つける|둘러보기|खोजें
Coming up today|Σήμερα στη συνέχεια|Hoy a continuación|À venir aujourd’hui|Heute noch|In programma oggi|A seguir hoje|Straks vandaag|Dziś jeszcze|Bugün sırada|Сегодня впереди|لاحقًا اليوم|今天即将开始|このあとの試合|오늘 예정|आज आगे
All scores|Όλα τα σκορ|Todos los resultados|Tous les scores|Alle Ergebnisse|Tutti i risultati|Todos os resultados|Alle uitslagen|Wszystkie wyniki|Tüm skorlar|Все результаты|كل النتائج|全部比分|すべてのスコア|전체 스코어|सभी स्कोर
Table, fixtures and scorers|Βαθμολογία, πρόγραμμα και σκόρερ|Clasificación, partidos y goleadores|Classement, matchs et buteurs|Tabelle, Spielplan und Torjäger|Classifica, calendario e marcatori|Classificação, jogos e marcadores|Stand, programma en topscorers|Tabela, terminarz i strzelcy|Puan durumu, fikstür ve golcüler|Таблица, матчи и бомбардиры|الترتيب والمباريات والهدافون|积分榜、赛程和射手榜|順位表・日程・得点者|순위, 일정, 득점자|तालिका, कार्यक्रम और गोलस्कोरर
Appearances|Συμμετοχές|Partidos|Matchs joués|Einsätze|Presenze|Jogos|Wedstrijden|Występy|Maç|Матчи|المشاركات|出场|出場|출전|मैच
Goals|Γκολ|Goles|Buts|Tore|Gol|Golos|Goals|Gole|Goller|Голы|الأهداف|进球|ゴール|득점|गोल
Live now|Ζωντανά τώρα|En directo|En direct|Jetzt live|In diretta|Ao vivo|Nu live|Na żywo|Canlı|Сейчас в эфире|مباشر الآن|直播中|ライブ中|실시간|अभी लाइव
Your teams|Οι ομάδες σου|Tus equipos|Vos équipes|Deine Teams|Le tue squadre|As tuas equipas|Jouw teams|Twoje drużyny|Takımların|Ваши команды|فرقك|我的球队|マイチーム|내 팀|आपकी टीमें
Headlines|Τίτλοι|Titulares|Titres|Schlagzeilen|Titoli|Manchetes|Koppen|Nagłówki|Manşetler|Заголовки|العناوين|头条|見出し|헤드라인|सुर्खियाँ
Christmas|Χριστούγεννα|Navidad|Noël|Weihnachten|Natale|Natal|Kerst|Święta|Noel|Рождество|عيد الميلاد|圣诞|クリスマス|크리스마스|क्रिसमस
Theme|Θέμα|Tema|Thème|Design|Tema|Tema|Thema|Motyw|Tema|Тема|السمة|主题|テーマ|테마|थीम
Background|Φόντο|Fondo|Arrière-plan|Hintergrund|Sfondo|Fundo|Achtergrond|Tło|Arka plan|Фон|الخلفية|背景|背景|배경|पृष्ठभूमि
Dark|Σκούρο|Oscuro|Sombre|Dunkel|Scuro|Escuro|Donker|Ciemny|Koyu|Тёмная|داكن|深色|ダーク|어둡게|गहरा
Light|Φωτεινό|Claro|Clair|Hell|Chiaro|Claro|Licht|Jasny|Açık|Светлая|فاتح|浅色|ライト|밝게|हल्का
Off|Κλειστό|No|Désactivé|Aus|No|Desligado|Uit|Wył.|Kapalı|Выкл.|إيقاف|关|オフ|끔|बंद
On|Ανοιχτό|Sí|Activé|An|Sì|Ligado|Aan|Wł.|Açık|Вкл.|تشغيل|开|オン|켬|चालू
Apply|Εφαρμογή|Aplicar|Appliquer|Anwenden|Applica|Aplicar|Toepassen|Zastosuj|Uygula|Применить|تطبيق|应用|適用|적용|लागू करें
Reset|Επαναφορά|Restablecer|Réinitialiser|Zurücksetzen|Ripristina|Repor|Herstellen|Resetuj|Sıfırla|Сбросить|إعادة ضبط|重置|リセット|초기화|रीसेट
Save|Αποθήκευση|Guardar|Enregistrer|Speichern|Salva|Guardar|Opslaan|Zapisz|Kaydet|Сохранить|حفظ|保存|保存|저장|सहेजें
Share|Κοινοποίηση|Compartir|Partager|Teilen|Condividi|Partilhar|Delen|Udostępnij|Paylaş|Поделиться|مشاركة|分享|共有|공유|साझा करें
Share result|Κοινοποίηση σκορ|Compartir resultado|Partager le score|Ergebnis teilen|Condividi risultato|Partilhar resultado|Score delen|Udostępnij wynik|Sonucu paylaş|Поделиться итогом|مشاركة النتيجة|分享结果|結果を共有|결과 공유|नतीजा साझा करें
Play|Παίξε|Jugar|Jouer|Spielen|Gioca|Jogar|Spelen|Graj|Oyna|Играть|العب|开始|プレイ|플레이|खेलें
Shoot|Σουτ|Disparar|Tirer|Schießen|Tira|Chutar|Schieten|Strzał|Şut|Удар|سدّد|射门|シュート|슛|शूट
Skip|Παράλειψη|Saltar|Passer|Überspringen|Salta|Saltar|Overslaan|Pomiń|Geç|Пропустить|تخطَّ|跳过|スキップ|건너뛰기|छोड़ें
Next shot|Επόμενο σουτ|Siguiente tiro|Tir suivant|Nächster Schuss|Prossimo tiro|Próximo remate|Volgend schot|Następny strzał|Sonraki şut|Следующий удар|التسديدة التالية|下一球|次のシュート|다음 슛|अगला शॉट
See result|Δες το σκορ|Ver resultado|Voir le score|Ergebnis ansehen|Vedi risultato|Ver resultado|Bekijk score|Zobacz wynik|Sonucu gör|Итог|عرض النتيجة|查看结果|結果を見る|결과 보기|नतीजा देखें
All sports|Όλα τα αθλήματα|Todos los deportes|Tous les sports|Alle Sportarten|Tutti gli sport|Todos os desportos|Alle sporten|Wszystkie sporty|Tüm sporlar|Все виды|كل الرياضات|全部运动|全競技|전체 종목|सभी खेल
Football only|Μόνο ποδόσφαιρο|Solo fútbol|Football seul|Nur Fußball|Solo calcio|Só futebol|Alleen voetbal|Tylko piłka|Sadece futbol|Только футбол|كرة القدم فقط|仅足球|サッカーのみ|축구만|केवल फ़ुटबॉल
Predictions|Προγνωστικά|Pronósticos|Pronostics|Tipps|Pronostici|Palpites|Voorspellingen|Typy|Tahminler|Прогнозы|التوقعات|竞猜|予想|승부 예측|भविष्यवाणी
Your prediction|Το προγνωστικό σου|Tu pronóstico|Ton pronostic|Dein Tipp|Il tuo pronostico|O teu palpite|Jouw voorspelling|Twój typ|Tahminin|Ваш прогноз|توقعك|你的预测|あなたの予想|내 예측|आपका अनुमान
Compare|Σύγκριση|Comparar|Comparer|Vergleichen|Confronta|Comparar|Vergelijken|Porównaj|Karşılaştır|Сравнить|مقارنة|对比|比較|비교|तुलना
Players|Παίκτες|Jugadores|Joueurs|Spieler|Giocatori|Jogadores|Spelers|Zawodnicy|Oyuncular|Игроки|اللاعبون|球员|選手|선수|खिलाड़ी
Teams|Ομάδες|Equipos|Équipes|Teams|Squadre|Equipas|Teams|Drużyny|Takımlar|Команды|الفرق|球队|チーム|팀|टीमें
Remind me|Υπενθύμιση|Recordarme|Me rappeler|Erinnern|Ricordami|Lembrar-me|Herinner mij|Przypomnij|Hatırlat|Напомнить|ذكّرني|提醒我|リマインド|알림 받기|याद दिलाएँ
Reminder set|Η υπενθύμιση μπήκε|Recordatorio activado|Rappel activé|Erinnerung aktiv|Promemoria attivo|Lembrete ativo|Herinnering aan|Przypomnienie ustawione|Hatırlatma kuruldu|Напоминание включено|تم ضبط التذكير|已设提醒|リマインド設定済み|알림 설정됨|रिमाइंडर सेट
Play and tools|Παιχνίδι και εργαλεία|Juegos y herramientas|Jeux et outils|Spiele und Tools|Giochi e strumenti|Jogos e ferramentas|Spel en tools|Gry i narzędzia|Oyun ve araçlar|Игры и инструменты|ألعاب وأدوات|玩法与工具|ゲームとツール|게임과 도구|खेल और टूल
Duel|Μονομαχία|Duelo|Duel|Duell|Duello|Duelo|Duel|Pojedynek|Düello|Дуэль|مبارزة|对决|対戦|대결|मुक़ाबला
`;
