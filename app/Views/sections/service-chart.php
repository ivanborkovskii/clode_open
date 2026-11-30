<?php
/**
 * Столбиковая диаграмма по месяцам.
 *
 * Нужна там, где число само по себе ничего не говорит, а важно
 * соотношение: в каком месяце объектов будет больше. Таблицей это
 * читается хуже — глаз сравнивает длину полосы быстрее, чем цифры
 * в столбик.
 *
 * Длина полосы считается из того же числа, которое выведено рядом,
 * поэтому диаграмма не может разойтись с подписью. Самый большой
 * месяц занимает всю ширину, остальные — долю от него.
 *
 * Своего скрипта у блока нет: ширина проставлена в разметке на сервере.
 * Без JavaScript диаграмма выглядит ровно так же.
 *
 * Оформление повторяет диаграмму долей на главной (.bars), но классы
 * свои: та живёт в home.css, который на страницах услуг не грузится,
 * а тащить ради трёх правил весь файл незачем.
 *
 * @var array $chart label, title, lead, unit (три формы слова),
 *                   items (name, value, note), total (name, value, note), note
 */

use App\Core\Text;
use App\Core\View;

$values = array_map(static fn (array $row): int => (int) $row['value'], $chart['items']);
$max    = max(1, ...$values);

// Единица измерения склоняется по числу: 15 объектов, 42 объекта,
// 1 объект. Строкой это не задать — в столбиках числа разные,
// и «42 объектов» на видном месте читается как небрежность.
$unit = static fn (int $count): string => Text::plural($count, ...$chart['unit']);
?>
<section class="section section--alt">
    <div class="container">
        <div class="section-head">
            <?php if (!empty($chart['label'])): ?>
                <p class="label"><?= View::e($chart['label']) ?></p>
            <?php endif; ?>
            <h2><?= View::e($chart['title']) ?></h2>
            <p class="section-head__lead"><?= View::e($chart['lead']) ?></p>
        </div>

        <ul class="chart">
            <?php foreach ($chart['items'] as $row): ?>
                <li class="chart__row">
                    <div class="chart__head">
                        <span class="chart__label"><?= View::e($row['name']) ?></span>
                        <span class="chart__value">
                            <?= (int) $row['value'] ?>
                            <span class="chart__unit"><?= View::e($unit((int) $row['value'])) ?></span>
                        </span>
                    </div>

                    <div class="chart__track">
                        <div class="chart__fill"
                             style="width: <?= (int) round((int) $row['value'] * 100 / $max) ?>%"></div>
                    </div>

                    <?php if (!empty($row['note'])): ?>
                        <p class="chart__note"><?= View::e($row['note']) ?></p>
                    <?php endif; ?>
                </li>
            <?php endforeach; ?>
        </ul>

        <?php if (!empty($chart['total'])): ?>
            <p class="chart__total">
                <span><?= View::e($chart['total']['name']) ?></span>
                <strong>
                    <?= (int) $chart['total']['value'] ?>
                    <?= View::e($unit((int) $chart['total']['value'])) ?><?php if (!empty($chart['total']['note'])): ?>,
                        <?= View::e($chart['total']['note']) ?>
                    <?php endif; ?>
                </strong>
            </p>
        <?php endif; ?>

        <?php if (!empty($chart['note'])): ?>
            <p class="tarif-note"><?= View::e($chart['note']) ?></p>
        <?php endif; ?>
    </div>
</section>
