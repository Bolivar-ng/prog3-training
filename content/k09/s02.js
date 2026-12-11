/* Kapitel 09 · Serie S02: Fallaufgabe Aktienhandel – im Prüfungsstil
   Format: siehe README.md. Frage-IDs niemals ändern oder neu vergeben.
   Eigenes Beispiel. Verhalten der richtigen Lösung mit javac/java (Java 21) geprüft: Kauf wartet mit
   await bis unter den Höchstpreis, Aktie vom Markt → wartender Auftrag endet mit ExecutionException,
   20 gleichzeitige Aufträge zahlen nie doppelt. */
P3.serie({
  id: 'K09-S02',
  kapitel: 'K09',
  titel: 'Fallaufgabe: Aktienhandel – Code beurteilen wie in der Prüfung',
  beschreibung: 'Aktien ändern ihren Kurs zeitgesteuert, ein Aktienkonto nimmt Kauf- und Verkaufaufträge mit Preisgrenze an und liefert sofort ein Future. Generierten Code beurteilen, Fehler begründen, den Kern eines Auftrags selbst schreiben: ScheduledExecutorService, Callable und Future, Lock und Condition, Race Conditions und Deadlocks.',
  neu: true,
  minutenProFrage: 3,
  themen: [
    { id: 'kurs',    name: 'Kurswechsel' },
    { id: 'auftrag', name: 'Kauf- und Verkaufaufträge' },
    { id: 'konto',   name: 'Konto und Depot' }
  ],
  faelle: [{
    id: 'A',
    titel: 'Aktienhandel',
    text: 'Eine **Aktie** hat eine Wertpapierkennnummer (WKN) und einen Kurs. Ihr Kurs ändert sich **alle paar Sekunden** zufällig um bis zu ±3 %; dafür benutzen **alle** Aktien einen gemeinsamen ScheduledExecutorService. Wer auf eine Kursänderung warten will, benutzt den Lock und die Condition der Aktie. `dieseAktieVomMarktNehmen()` beendet den Handel mit dieser Aktie.\n\nEin **Aktienkonto** (Unterklasse von Konto) hat zusätzlich ein **Depot**: für jede Aktie die Stückzahl. `kaufauftrag(wkn, anzahl, hoechstpreis)` gibt **sofort** ein `Future<Geldbetrag>` zurück und wartet **asynchron**, bis der Kurs **unter** den Höchstpreis fällt; dann wird gekauft, wenn der Kontostand reicht (sonst 0 €). `verkaufauftrag(wkn, minimalpreis)` wartet, bis der Kurs den Minimalpreis **erreicht**, und verkauft den ganzen Bestand. Beim **Abheben** darf das Konto bis zum **halben Depotwert** überzogen werden.\n\nVerboten sind `sleep()`, `new Thread()` und `wait`/`notify`. Unten der vorgegebene, **richtige** Teil von Aktie (JavaDoc gekürzt).',
    code: `public class Aktie {
    private static final ScheduledExecutorService KURSWECHSLER =
            Executors.newScheduledThreadPool(2);
    private final String wkn;
    private volatile Geldbetrag kurs;
    private final ReentrantLock aktienlock = new ReentrantLock();
    private final Condition kursHatSichGeaendert = aktienlock.newCondition();
    private final ScheduledFuture<?> kurswechsel;

    public Aktie(String wkn, Geldbetrag kurs) {
        //… Prüfungen, in die Map aller Aktien eintragen …
        int zeit = ZUFALL.nextInt(1, 6);
        kurswechsel = KURSWECHSLER.scheduleAtFixedRate(
                this::kursAendern, zeit, zeit, TimeUnit.SECONDS);
    }

    private void kursAendern() {
        double prozent = ZUFALL.nextDouble(-3, 3);
        aktienlock.lock();
        try {
            kurs = kurs.mal((100 + prozent) / 100);
            kursHatSichGeaendert.signalAll();
        } finally {
            aktienlock.unlock();
        }
    }

    public Geldbetrag getKurs() { return kurs; }
    ReentrantLock getAktienlock() { return aktienlock; }
    Condition getKursHatSichGeaendert() { return kursHatSichGeaendert; }
}`
  }],
  fragen: [

    { id: 'K09-S02-F01', sec: 'auftrag', fall: 'A', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 4, minuten: 7, t: 'A1 · Generierter Kaufauftrag',
      prompt: 'Eine KI hat Ihnen diesen Kaufauftrag generiert. Er kompiliert und kauft im ersten Test auch. Was halten Sie davon? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `public Future<Geldbetrag> kaufauftrag(String wkn, int anzahl, Geldbetrag hoechstpreis) {
    ExecutorService service = Executors.newCachedThreadPool();
    Aktie aktie = Aktie.getAktie(wkn);
    return service.submit(() -> {
        aktie.getAktienlock().lock();
        if (aktie.getKurs().compareTo(hoechstpreis) >= 0)
            aktie.getKursHatSichGeaendert().await();
        Geldbetrag preis = aktie.getKurs().mal(anzahl);
        if (getKontostand().minus(preis).isNegativ())
            return Geldbetrag.NULL_EURO;
        setKontostand(getKontostand().minus(preis));
        depot.merge(aktie, anzahl, Integer::sum);
        aktie.getAktienlock().unlock();
        return preis;
    });
}`,
      kernpunkte: [
        '**Pro Aufruf ein neuer Pool**, der nie heruntergefahren wird: Threads werden nicht wiederverwendet, das Programm endet nicht. Richtig: **ein** Pool als Attribut plus eine Methode zum Beenden.',
        '**`if` statt `while`** vor `await()`: Nach dem Aufwachen wird nicht neu geprüft. Jede Kursänderung weckt den Auftrag, auch eine nach **oben**, und er kauft dann über dem Höchstpreis.',
        '**`unlock()` nicht in `finally`**: Bei einer Exception, aber auch beim frühen `return` (zu wenig Geld!), bleibt der Lock **für immer gesperrt**. Danach blockieren Kurswechsel und alle anderen Aufträge dieser Aktie.',
        '**Kontostand prüfen und abziehen ist nicht gegen andere Aufträge geschützt**: Der Aktien-Lock schützt nur Aufträge **derselben** Aktie. Zwei Aufträge für verschiedene Aktien können mit demselben Geld bezahlen (Race Condition). Prüfen und Abziehen gehören in **einen** gemeinsamen kritischen Abschnitt des Kontos (z. B. `synchronized(this)`).'
      ],
      model: 'Vier Fehler: neuer Pool pro Aufruf, if statt while, unlock nicht in finally (das frühe return ist dabei der heimtückischste Fall), ungeschütztes Prüfen und Abziehen auf dem Konto.',
      explain: 'Der erste Test klappt, weil der Kurs zufällig schon passt und genug Geld da ist. Genau solche Fehler zeigen sich erst unter Last oder im Grenzfall.' },

    { id: 'K09-S02-F02', sec: 'auftrag', fall: 'A', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 5, t: 'A2 · Generierter Verkaufauftrag',
      prompt: 'Auch diesen Verkaufauftrag hat die KI generiert. Was halten Sie davon? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `public Future<Geldbetrag> verkaufauftrag(String wkn, Geldbetrag minimalpreis)
        throws InterruptedException {
    Aktie aktie = Aktie.getAktie(wkn);
    while (aktie.getKurs().compareTo(minimalpreis) < 0)
        TimeUnit.SECONDS.sleep(1);
    Geldbetrag erloes = verkaufen(aktie);      // bucht um, liefert den Erlös
    return CompletableFuture.completedFuture(erloes);
}`,
      kernpunkte: [
        'Die Methode ist **nicht asynchron**: Sie wartet **im Thread des Aufrufers**, bis der Preis erreicht ist, und gibt erst dann ein schon fertiges Future zurück. Der Aufrufer ist so lange **blockiert**, mehrere Aufträge gleichzeitig sind unmöglich.',
        '**Aktives Warten** mit `sleep` (in der Aufgabe sogar verboten, auch `TimeUnit.sleep`): Der Thread wacht jede Sekunde umsonst auf und reagiert bis zu 1 s zu spät. Außerdem muss der Aufrufer plötzlich eine `InterruptedException` behandeln.',
        'Richtig: die Arbeit als **Callable an den Pool** geben (`submit`) und darin mit Lock + `while (...) await()` auf die **Condition** der Aktie warten; die Methode gibt sofort das Future zurück.'
      ],
      model: 'Ein Future, das erst zurückkommt, wenn alles erledigt ist, ist nur Verpackung: Das Warten muss in einem Pool-Thread passieren, und zwar mit await statt sleep.',
      explain: '`CompletableFuture.completedFuture` ist nur dann sinnvoll, wenn das Ergebnis wirklich sofort feststeht, z. B. „nichts im Depot, also 0 €“.' },

    { id: 'K09-S02-F03', sec: 'kurs', fall: 'A', type: 'mc', t: 'A3 · Kurswechsel ohne Zuweisung',
      prompt: 'In einer anderen Lösung steht in `kursAendern()` nur die Zeile `kurs.mal((100 + prozent) / 100);` (sonst wie vorgegeben). Was passiert?',
      options: [
        'Der Kurs ändert sich ganz normal, nur etwas langsamer',
        'Compilerfehler, weil der Rückgabewert nicht benutzt wird',
        'Der Kurs ändert sich nie, die Wartenden werden trotzdem geweckt',
        'Es fliegt bei jedem Kurswechsel eine UnsupportedOperationException'
      ],
      answer: 2,
      explain: '`Geldbetrag` ist **unveränderlich**: `mal()` liefert ein **neues** Objekt, und das wird weggeworfen. Kompilieren klappt (Rückgabewerte darf man ignorieren). `signalAll()` läuft weiter, die geweckten Aufträge finden aber immer denselben Kurs vor. Richtig: `kurs = kurs.mal(...)`.' },

    { id: 'K09-S02-F04', sec: 'kurs', fall: 'A', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 5, t: 'A4 · Vom Markt nehmen',
      prompt: 'So wurde `dieseAktieVomMarktNehmen()` umgesetzt. Was halten Sie davon? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `public void dieseAktieVomMarktNehmen() {
    alleAktien.remove(this.wkn);
}`,
      kernpunkte: [
        'Der **Kurswechsel läuft weiter**: Der Task im ScheduledExecutorService wird nicht beendet. Richtig: das gespeicherte `ScheduledFuture` mit `kurswechsel.cancel(false)` stoppen.',
        'Aufträge, die **schon warten**, kennen die Aktie direkt (nicht über die Map): Sie werden weiter geweckt und können die vom Markt genommene Aktie **trotzdem noch kaufen oder verkaufen**. Oder sie warten ewig, wenn der Preis nie passt.',
        'Lösung: einen Zustand „nicht mehr gehandelt“ setzen (z. B. `volatile boolean gehandelt`), unter dem Lock **`signalAll()`** aufrufen, und die Aufträge prüfen den Zustand in ihrer `while`-Bedingung und brechen mit einer Exception ab.'
      ],
      model: 'Aus der Map entfernen verhindert nur neue Aufträge. Laufender Kurswechsel und wartende Aufträge bekommen davon nichts mit.',
      explain: 'Typisches Muster: Wer Threads warten lässt, muss beim Beenden auch an die Wartenden denken: aufwecken und ihnen sagen, dass es vorbei ist.' },

    { id: 'K09-S02-F05', sec: 'auftrag', fall: 'A', type: 'mc', wichtig: true, t: 'A5 · Auftrag gestrichen',
      prompt: 'Ein Kaufauftrag wartet noch in `await()`. Das Hauptprogramm ruft `f.cancel(true)` und danach `f.get()` auf. Was passiert bei `f.get()`?',
      options: [
        'Es wartet, bis der Kurs doch noch unter den Höchstpreis fällt',
        'Es liefert 0 €, weil nichts gekauft wurde',
        'Es wirft eine ExecutionException mit einer InterruptedException als Ursache',
        'Es wirft eine CancellationException'
      ],
      answer: 3,
      explain: 'Nach `cancel` liefert `get()` nie ein Ergebnis, sondern wirft sofort eine **CancellationException**. `cancel(true)` unterbricht zusätzlich den Pool-Thread: `await()` wirft, der Lock wird im `finally` freigegeben. Die ExecutionException mit InterruptedException bekommt man dagegen, wenn der Thread **ohne** cancel unterbrochen wird, etwa durch `shutdownNow()`.' },

    { id: 'K09-S02-F06', sec: 'konto', fall: 'A', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 5, t: 'A6 · Ein Pool für alle Konten',
      prompt: 'Im Aktienkonto steht der Pool für die Aufträge so. Was halten Sie davon? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `private static final ExecutorService AUFTRAEGE = Executors.newCachedThreadPool();

/**
 * bricht alle wartenden Aufträge dieses Kontos ab
 */
public void auftraegeBeenden() {
    AUFTRAEGE.shutdownNow();
}`,
      kernpunkte: [
        'Der Pool ist **static**, gehört also **allen** Aktienkonten gemeinsam. Das ist an sich in Ordnung (weniger Threads, ein Pool für alles).',
        'Aber `auftraegeBeenden()` ist eine **Instanzmethode** und verspricht „dieses Konto“: Sie unterbricht die Aufträge **aller** Konten, und danach nimmt der Pool **nie wieder** Aufträge an (`RejectedExecutionException` für jedes Konto).',
        'Entweder ein Pool **pro Konto** (Instanzattribut) passend zur Methode, oder beim static Pool das Beenden als **static** Methode für das Programmende anbieten und einzelne Aufträge über ihre Futures mit `cancel` abbrechen.'
      ],
      model: 'static oder nicht ist eine Entscheidung darüber, wem der Pool gehört. Die Methode, die ihn beendet, muss zur selben Ebene passen.',
      explain: 'Die Frage „static oder Instanz-ExecutorService?“ hat keine einzige richtige Antwort, aber die Begründung muss zu den Methoden passen, die den Pool benutzen und beenden.' },

    { id: 'K09-S02-F07', sec: 'auftrag', fall: 'A', type: 'explain', wichtig: true, kind: 'Code schreiben', punkte: 4, minuten: 8, t: 'A7 · Der Kauf, richtig',
      prompt: 'Schreiben Sie den Callable für `kaufauftrag` richtig. Gegeben sind im Aktienkonto die Attribute `private final ExecutorService auftraege` und `private final Map<Aktie, Integer> depot` sowie die lokale Variable `aktie`. Wird die Aktie während des Wartens vom Markt genommen (`aktie.isGehandelt()` liefert dann false), soll der Auftrag mit einer `AktieNichtVorhandenException` enden.',
      kernpunkte: [
        '`lock()` vor dem `try`, `unlock()` im **`finally`**.',
        'Warten mit **`while`** (Kurs noch zu hoch **und** Aktie gehandelt) und `await()` auf der Condition der Aktie.',
        'Danach: vom Markt genommen → Exception werfen; sonst Gesamtpreis berechnen.',
        'Kontostand **prüfen und abziehen in einem geschützten Abschnitt** des Kontos (`synchronized(this)`), Depot mit `merge` erhöhen; bei zu wenig Geld 0 € zurückgeben.'
      ],
      model: 'Jeder Kernpunkt ist ein Punkt: finally, while mit beiden Bedingungen, Abbruch beim Delisting, Prüfen+Abziehen geschützt.',
      modelCode: `Callable<Geldbetrag> kauf = () -> {
    aktie.getAktienlock().lock();
    try {
        while (aktie.isGehandelt()
                && aktie.getKurs().compareTo(hoechstpreis) >= 0)
            aktie.getKursHatSichGeaendert().await();
        if (!aktie.isGehandelt())
            throw new AktieNichtVorhandenException();
        Geldbetrag preis = aktie.getKurs().mal(anzahl);
        synchronized (this) {              // this = das Aktienkonto
            if (getKontostand().minus(preis).isNegativ())
                return Geldbetrag.NULL_EURO;
            setKontostand(getKontostand().minus(preis));
            depot.merge(aktie, anzahl, Integer::sum);
        }
        return preis;
    } finally {
        aktie.getAktienlock().unlock();
    }
};
return auftraege.submit(kauf);`,
      explain: 'Im Lambda ist `this` das umgebende Aktienkonto, Lambdas haben kein eigenes `this`. Das `return` mitten im `try` ist hier unproblematisch, weil `finally` trotzdem entsperrt.' },

    { id: 'K09-S02-F08', sec: 'konto', fall: 'A', type: 'explain', wichtig: true, kind: 'Begründen', punkte: 3, minuten: 5, t: 'A8 · Depotwert unter Sperre',
      prompt: 'Jemand will den Depotwert „besonders sicher“ berechnen und sperrt dafür jede Aktie. Der Kaufauftrag ist wie in A7. Was halten Sie davon? Falls Sie Bedenken haben, begründen Sie sie.',
      code: `@Override
public synchronized boolean abheben(Geldbetrag betrag) throws GesperrtException {
    //… Prüfungen …
    Geldbetrag erlaubt = depotwert().mal(0.5);
    //… abziehen, wenn Kontostand + erlaubt reicht …
}

private Geldbetrag depotwert() {
    Geldbetrag summe = Geldbetrag.NULL_EURO;
    for (Map.Entry<Aktie, Integer> e : depot.entrySet()) {
        e.getKey().getAktienlock().lock();
        try {
            summe = summe.plus(e.getKey().getKurs().mal(e.getValue()));
        } finally {
            e.getKey().getAktienlock().unlock();
        }
    }
    return summe;
}`,
      kernpunkte: [
        '**Deadlock-Gefahr**: `abheben` hält die Sperre des **Kontos** und will dann die Sperre einer **Aktie**. Der Kaufauftrag hält die Sperre der **Aktie** und will dann die des **Kontos** (`synchronized(this)`): **umgekehrte Reihenfolge**.',
        'Ablauf: Thread 1 ist in `abheben` (Konto gesperrt) und wartet auf Aktie X, Thread 2 ist im Kauf von X (Aktie gesperrt) und wartet auf das Konto: Beide warten **für immer**.',
        'Abhilfe: die Sperren **immer in derselben Reihenfolge** nehmen, oder hier einfach **ohne** Aktien-Lock lesen: `kurs` ist `volatile`, ein einzelner Lesezugriff ist sicher und der Depotwert ist ohnehin nur eine Momentaufnahme.'
      ],
      model: 'Mehr Sperren ist nicht automatisch sicherer: Zwei Sperren, die in unterschiedlicher Reihenfolge genommen werden, sind das klassische Rezept für einen Deadlock.',
      explain: 'Erkennungsmerkmal in der Klausur: Eine Methode, die schon eine Sperre hält, ruft etwas auf, das eine andere Sperre nimmt, und anderswo passiert es umgekehrt.' },

    { id: 'K09-S02-F09', sec: 'konto', fall: 'A', type: 'review', t: 'A9 · Review: Abheben mit Depot',
      prompt: 'Welche Befunde treffen auf diese Umsetzung von `abheben` zu? (Die Prüfungen auf null, negativ und gesperrt stehen darüber.)',
      code: `@Override
public boolean abheben(Geldbetrag betrag) throws GesperrtException {
    //… Prüfungen …
    if (!getKontostand().plus(depotwert()).minus(betrag).isNegativ()) {
        setKontostand(getKontostand().minus(betrag));
        return true;
    }
    return false;
}`,
      findings: [
        { text: 'Es darf um den **ganzen** Depotwert überzogen werden statt nur um die Hälfte.', correct: true, why: 'Verlangt ist der halbe Depotwert: `depotwert().mal(0.5)`.' },
        { text: 'Ohne `synchronized` kann ein gleichzeitiger Kauf zwischen Prüfen und Abziehen Geld abbuchen (Race Condition).', correct: true, why: 'Prüfen und Abziehen müssen mit denselben Sperren geschützt sein wie im Kauf und Verkauf.' },
        { text: 'Der Depotwert kann sich zwischen zwei Aufrufen ändern, obwohl niemand kauft oder verkauft.', correct: true, why: 'Die Kurse ändern sich ständig, also auch der Wert der Aktien im Depot.' },
        { text: '`abheben` darf in einer Unterklasse nicht überschrieben werden, weil Konto es schon implementiert.', correct: false, why: '`abheben` ist in Konto abstrakt und **muss** überschrieben werden.' }
      ],
      explain: 'Drei echte Befunde: falscher Faktor, fehlender Schutz, und ein inhaltlicher Punkt, den man kennen muss, um das Verhalten zu erklären.' },

    { id: 'K09-S02-F10', sec: 'kurs', fall: 'A', type: 'mc', t: 'A10 · Der richtige Takt',
      prompt: 'Der Kurs soll sich „alle `zeit` Sekunden“ ändern. Warum passt `scheduleAtFixedRate` hier besser als `scheduleWithFixedDelay`?',
      options: [
        'Weil nur scheduleAtFixedRate mit einem Runnable funktioniert',
        'Weil die Startzeitpunkte fest im Takt liegen, egal wie lange es dauert',
        'Weil scheduleWithFixedDelay nur einmal ausführt',
        'Weil scheduleWithFixedDelay für jede einzelne Ausführung einen eigenen Thread braucht'
      ],
      answer: 1,
      explain: 'AtFixedRate startet bei 0, zeit, 2·zeit … Sekunden. WithFixedDelay wartet nach jedem **Ende** noch einmal `zeit` Sekunden, die Abstände werden also um die Laufzeit länger. Beide wiederholen, beide nehmen Runnables.' }
  ]
});
