/* Kapitel 09 · Zusammenfassung Executors
   Eigene Formulierungen und Beispiele, keine Folienkopien. Alle Ausgaben mit Java geprüft. */
P3.zusammenfassung('K09', 'K09 · Executors', `
<p>In K08 hast du Threads <strong>von Hand</strong> erzeugt, gestartet und beendet. Das Paket <code>java.util.concurrent</code> nimmt dir diese Arbeit ab: Ein <strong>Executor</strong> verwaltet die Threads, du gibst ihm nur noch <strong>Aufgaben</strong>. Alles aus K08 gilt weiter (Race Conditions, <code>interrupt</code>, <code>while</code> vor dem Warten), die neuen Werkzeuge machen es nur bequemer und sicherer.</p>

<div class="box pruefung"><b>Für die Prüfung</b>Typische Aufgaben: Executor-Code beurteilen („Was halten Sie davon?“): wird der Pool wiederverwendet, wird er heruntergefahren, wird ein Lock in <code>finally</code> freigegeben, reagiert die Aufgabe auf einen Abbruch? Dazu Ausgaben mit <code>Future.get()</code> vorhersagen, <code>shutdown</code> gegen <code>shutdownNow</code> und die Wahl der richtigen <code>schedule</code>-Methode.</div>

<h2>1. Die Idee: ein Team statt Einzelkämpfer</h2>
<p>Stell dir ein Restaurant vor: Du legst nur Bestellzettel hin (<strong>Tasks</strong>), ein freier Koch (<strong>Thread</strong>) nimmt den nächsten. Die Köche werden <strong>wiederverwendet</strong> und nicht für jede Pizza neu eingestellt. So ein Team heißt <strong>Thread-Pool</strong>.</p>
<pre><code>ExecutorService service = Executors.newCachedThreadPool();
service.submit(() -> System.out.println("Aufgabe 1"));
service.submit(() -> System.out.println("Aufgabe 2"));
service.shutdown();      // keine neuen Aufgaben mehr, angenommene werden erledigt</code></pre>
<table>
<tr><th>Erzeugen mit <code>Executors.…</code></th><th>Threads</th></tr>
<tr><td><code>newCachedThreadPool()</code></td><td>so viele wie nötig; freie werden wiederverwendet, lange ungenutzte entsorgt</td></tr>
<tr><td><code>newFixedThreadPool(n)</code></td><td>genau <strong>n</strong>; weitere Aufgaben <strong>warten</strong> in einer Schlange</td></tr>
<tr><td><code>newSingleThreadExecutor()</code></td><td>genau <strong>einer</strong>: Aufgaben laufen der Reihe nach</td></tr>
<tr><td><code>newScheduledThreadPool(n)</code></td><td>für zeitgesteuerte Aufgaben (Abschnitt 5)</td></tr>
</table>
<p>Geprüft: 10 Aufgaben an <code>newFixedThreadPool(2)</code> werden von nur zwei Threads erledigt (pool-1-thread-1 und pool-1-thread-2).</p>

<h2>2. Aufgaben abgeben und den Pool beenden</h2>
<ul>
<li><code>submit(aufgabe)</code> gibt ein <strong>Future</strong> zurück, über das man abbrechen oder ein Ergebnis abholen kann. <code>execute(aufgabe)</code> gibt nichts zurück.</li>
<li><strong>Einen</strong> Pool für alle Aufgaben, zum Beispiel als Attribut. Einen neuen Pool pro Methodenaufruf zu erzeugen, macht den Sinn des Pools (Wiederverwenden) zunichte.</li>
<li>Der Pool hält seine Threads am Leben, um sie wiederzuverwenden. <strong>Ohne <code>shutdown()</code> endet das Programm nicht</strong>, auch wenn alle Aufgaben fertig sind. Geprüft: „main fertig“ wird ausgegeben, das Programm läuft trotzdem weiter.</li>
</ul>
<table>
<tr><th></th><th>neue Aufgaben</th><th>laufende</th><th>wartende</th></tr>
<tr><td><code>shutdown()</code></td><td>abgelehnt</td><td>laufen zu Ende</td><td>werden noch erledigt</td></tr>
<tr><td><code>shutdownNow()</code></td><td>abgelehnt</td><td>bekommen <code>interrupt()</code></td><td>nicht gestartet, als <code>List&lt;Runnable&gt;</code> zurückgegeben</td></tr>
</table>
<p>Nach dem Herunterfahren wirft jedes <code>submit</code> eine <strong>RejectedExecutionException</strong>. Weil <code>shutdown()</code> angenommene Aufgaben noch erledigt, darf man es direkt nach dem letzten <code>submit</code> aufrufen.</p>

<h2>3. Callable und Future: Aufgaben mit Ergebnis</h2>
<p>Wie bei der Reinigung: Jacke abgeben, <strong>Abholschein</strong> bekommen (Future), weiter einkaufen, später abholen und notfalls an der Theke warten.</p>
<pre><code>Callable&lt;Integer&gt; rechnen = () -> {
    Thread.sleep(500);          // kein try nötig: call() darf werfen
    System.out.print("B");
    return 42;
};
Future&lt;Integer&gt; f = service.submit(rechnen);
System.out.print("A");
int x = f.get();                // wartet, bis das Ergebnis da ist
System.out.print("C" + x);      // Ausgabe: ABC42</code></pre>
<table>
<tr><th></th><th>Runnable</th><th>Callable&lt;V&gt;</th></tr>
<tr><td>Methode</td><td><code>void run()</code></td><td><code>V call() throws Exception</code></td></tr>
<tr><td>Ergebnis</td><td>keins</td><td>ja</td></tr>
<tr><td>checked Exceptions</td><td>nicht erlaubt</td><td>erlaubt</td></tr>
<tr><td>wiederholt planbar</td><td>ja</td><td>nein</td></tr>
</table>
<ul>
<li><code>get()</code> <strong>blockiert</strong> den Aufrufer, bis das Ergebnis da ist. Wirft <code>call()</code> eine Exception, kommt sie bei <code>get()</code> verpackt als <strong>ExecutionException</strong> an (<code>getCause()</code> liefert die ursprüngliche).</li>
<li><code>isDone()</code> fragt ohne Warten, ob die Aufgabe fertig ist.</li>
<li>Ein Runnable abgegeben mit <code>submit</code> liefert ein <code>Future&lt;?&gt;</code>; sein <code>get()</code> gibt <code>null</code> zurück.</li>
</ul>

<h2>4. Abbrechen mit cancel(true)</h2>
<p><code>future.cancel(true)</code> ruft beim ausführenden Thread nur <code>interrupt()</code> auf. Wie in K08 muss die Aufgabe <strong>selbst reagieren</strong>. Setzt sie im <code>catch</code> das Flag wieder und läuft in einer Endlosschleife weiter, hört sie nie auf: Das nächste <code>sleep</code> wirft sofort wieder, und die Schleife rast. Geprüft: über 100 000 Durchläufe in 0,2 Sekunden, obwohl <code>isCancelled()</code> bereits <code>true</code> meldet. <code>isCancelled()</code> sagt nur „Abbruch verlangt“, nicht „Aufgabe beendet“.</p>
<div class="box achtung"><b>Richtig reagieren</b>Im <code>catch</code> die Aufgabe beenden (<code>return</code> oder Schleife verlassen). Noch besser bei Wiederholungen: gar keine eigene Endlosschleife, sondern ein ScheduledExecutorService.</div>

<h2>5. Zeitgesteuert: ScheduledExecutorService</h2>
<pre><code>ScheduledExecutorService s = Executors.newSingleThreadScheduledExecutor();
s.schedule(aufgabe, 5, TimeUnit.SECONDS);                  // einmal, nach 5 s
s.scheduleAtFixedRate(aufgabe, 0, 1, TimeUnit.SECONDS);    // fester Takt: jede Sekunde starten
s.scheduleWithFixedDelay(aufgabe, 0, 3, TimeUnit.MINUTES); // feste Pause nach jedem Ende</code></pre>
<ul>
<li><strong>AtFixedRate</strong>: die Startzeitpunkte sind fest (0, 1, 2, 3 s …). <strong>WithFixedDelay</strong>: die Pause nach dem Ende ist fest; dauert die Aufgabe 0,3 s, startet sie bei 0, 1,3, 2,6 s …</li>
<li>Die Aufgabe macht <strong>einen</strong> Schritt, das Wiederholen übernimmt der Service: keine Endlosschleife und kein <code>sleep</code> in der Aufgabe.</li>
<li>Wiederholt werden kann nur ein <strong>Runnable</strong>, kein Callable. Stoppen mit dem zurückgegebenen <code>ScheduledFuture</code> (<code>cancel</code>) oder mit <code>shutdownNow()</code>.</li>
</ul>

<h2>6. Atomic-Klassen</h2>
<p><code>zaehler = zaehler + 1</code> besteht aus lesen, rechnen, schreiben und kann dazwischen unterbrochen werden (Race Condition, K08). <code>AtomicInteger</code> erledigt es in <strong>einem unteilbaren</strong> Schritt, ganz ohne <code>synchronized</code>:</p>
<pre><code>private final AtomicInteger zaehler = new AtomicInteger(0);
zaehler.incrementAndGet();      // +1, liefert den neuen Wert
zaehler.getAndIncrement();      // +1, liefert den alten Wert
zaehler.addAndGet(5);           // +5</code></pre>
<p>Grenze: Das hilft nur für <strong>einen einzelnen</strong> Wert. Müssen zwei Werte zusammen stimmen (Summe und Anzahl), braucht man weiterhin eine Sperre.</p>

<h2>7. Lock: synchronized zum Anfassen</h2>
<pre><code>private final Lock lock = new ReentrantLock();

lock.lock();
try {
    //kritischer Abschnitt
} finally {
    lock.unlock();              // immer in finally
}</code></pre>
<ul>
<li><code>synchronized</code> gibt die Sperre beim Verlassen <strong>automatisch</strong> frei, auch bei einer Exception. Beim Lock muss <code>unlock()</code> wirklich erreicht werden. Fliegt vorher eine Exception, bleibt er für immer gesperrt und alle anderen warten ewig. Geprüft: ohne <code>finally</code> liefert ein späteres <code>tryLock()</code> <code>false</code>, mit <code>finally</code> <code>true</code>.</li>
<li><code>tryLock()</code> sperrt nur, wenn der Lock frei ist, und liefert sonst sofort <code>false</code>. <code>lockInterruptibly()</code> wartet, lässt sich dabei aber mit <code>interrupt()</code> abbrechen.</li>
<li>Alle beteiligten Threads müssen <strong>denselben</strong> Lock benutzen.</li>
</ul>

<h2>8. Condition: wait/notify für Locks</h2>
<table>
<tr><th>synchronized</th><th>Lock</th></tr>
<tr><td><code>obj.wait()</code></td><td><code>bedingung.await()</code></td></tr>
<tr><td><code>obj.notify()</code></td><td><code>bedingung.signal()</code></td></tr>
<tr><td><code>obj.notifyAll()</code></td><td><code>bedingung.signalAll()</code></td></tr>
</table>
<pre><code>private final Condition genugGeld = lock.newCondition();

lock.lock();
try {
    while (geld &lt; betrag)
        genugGeld.await();      // gibt den Lock frei und schläft
    geld -= betrag;
} finally {
    lock.unlock();
}</code></pre>
<ul>
<li><code>await</code> und <code>signal</code> nur, während man den Lock hält, sonst <strong>IllegalMonitorStateException</strong>.</li>
<li>Die Condition prüft selbst nichts: die Bedingung schreibst du, und zwar mit <code>while</code>, weil nach dem Aufwachen ein anderer schneller gewesen sein kann.</li>
<li>Vorteil gegenüber <code>wait</code>/<code>notify</code>: mehrere Conditions pro Lock (z. B. „nicht voll“ und „nicht leer“), also gezielteres Wecken.</li>
</ul>
`);
