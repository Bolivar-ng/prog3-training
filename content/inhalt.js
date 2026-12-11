/* Inhaltsverzeichnis der Plattform.
   Neues Kapitel: Eintrag anhängen. Neue Serie: Dateiname (ohne .js) an "serien" anhängen
   und die Datei content/<ordner>/<serie>.js anlegen. Reihenfolge hier = Reihenfolge auf der Seite. */
P3.kapitel([
  {
    id: 'K00',
    ordner: 'k00',
    titel: 'Grundlagen und Wiederholung',
    beschreibung: 'Qualitätsregeln, Namen und JavaDoc, Referenzen, equals/hashCode, Exceptions, switch, Bankprojekt und Übung 0.',
    zusammenfassung: true,
    serien: ['s03', 's04']
  },
  {
    id: 'K01',
    ordner: 'k01',
    titel: 'Maven',
    beschreibung: 'Build-Management: GAV, pom.xml, Lebenszyklus, Dependencies und Scopes, Plugins und Goals, typische Fehler.',
    zusammenfassung: true,
    serien: ['s01', 's02', 's03']
  },
  {
    id: 'K02',
    ordner: 'k02',
    titel: 'Interfaces',
    beschreibung: 'Interfaces schreiben und verwenden, die Wege der Implementierung (innere, anonyme Klassen), this, compareTo, instanceof, funktionale Interfaces und Lambda-Ausdrücke.',
    zusammenfassung: true,
    serien: ['s01', 's02']
  },
  {
    id: 'K03',
    ordner: 'k03',
    titel: 'Enums und Records',
    beschreibung: 'Enums als abgeschlossene Konstantensammlungen mit Attributen und Methoden, geschenkte Methoden, Vergleich mit ==, Records mit kompaktem Konstruktor und flacher Unveränderlichkeit.',
    zusammenfassung: true,
    serien: ['s01', 's02', 's03']
  },
  {
    id: 'K04',
    ordner: 'k04',
    titel: 'Collections',
    beschreibung: 'Generische Klassen richtig benutzen, List, Set und Map mit ihren Klassen, for-each und Iterator, HashSet gegen TreeSet, Sichten auf Maps und die Hilfsklasse Collections.',
    zusammenfassung: true,
    serien: ['s01', 's02', 's03', 's04']
  },
  {
    id: 'K05',
    ordner: 'k05',
    titel: 'Generische Klassen',
    beschreibung: 'Generische Klassen und Methoden selbst schreiben, Aufruf und Inferenz, Wildcard ?, Upper und Lower Bounds, die Faustregel extends/super, Comparable<? super T> und was mit Typparametern verboten ist.',
    zusammenfassung: true,
    serien: ['s01', 's02', 's03']
  },
  {
    id: 'K06',
    ordner: 'k06',
    titel: 'Mocking mit Mockito',
    beschreibung: 'Klassen unabhängig voneinander testen: Mock-Objekte erzeugen und einrichten, Aufrufe verifizieren, ArgumentMatchers und ArgumentCaptor, Reihenfolge, Dependency Injection und die typischen Fallen beim Testen.',
    zusammenfassung: true,
    serien: ['s01', 's02', 's03']
  },
  {
    id: 'K07',
    ordner: 'k07',
    titel: 'Funktionale Interfaces und Streams',
    beschreibung: 'Die wichtigsten funktionalen Interfaces im Kopf und welcher Typ zu welchem Lambda passt. Streams: intermediate und terminal Operations, lazy und Ausführungsreihenfolge, reduce und collect, Collectors und Collector.of, stateless und non-interfering.',
    zusammenfassung: true,
    serien: ['s01', 's02', 's03', 's04']
  },
  {
    id: 'K08',
    ordner: 'k08',
    titel: 'Threads',
    beschreibung: 'Mehrere Ausführungsstränge: Threads starten und steuern (start, run, join, sleep), Race Conditions erkennen, kritische Abschnitte mit synchronized schützen, mit wait und notify aufeinander warten, Threads sauber mit interrupt beenden.',
    zusammenfassung: true,
    serien: ['s01', 's02', 's03', 's04', 's05']
  },
  {
    id: 'K09',
    ordner: 'k09',
    titel: 'Executors',
    beschreibung: 'Threads nicht mehr von Hand verwalten: Thread-Pools mit ExecutorService, Ergebnisse mit Callable und Future, zeitgesteuerte Aufgaben, Atomic-Klassen sowie Lock und Condition als Alternative zu synchronized und wait/notify.',
    zusammenfassung: true,
    serien: ['s01', 's02']
  },
  {
    id: 'K90',
    ordner: 'tests',
    bereich: 'tests',              // eigener Bereich „Probetests“ oben auf der Startseite
    titel: 'Probetests',
    beschreibung: 'Tests wie in der Prüfung, 30 bis 40 Minuten, Theorie und Praxis aus allen bisherigen Kapiteln plus Prog-2-Wiederholung.',
    zusammenfassung: false,
    serien: ['t01', 't02', 't03', 't04', 't05', 't06', 't07', 't08', 't09', 't10', 't11', 't12']
  }
]);
