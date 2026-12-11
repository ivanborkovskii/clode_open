<?php
/**
 * Страница статьи.
 *
 * Порядок блоков: текст → оценка → комментарии → похожие статьи → заявка.
 * Заявка стоит последней намеренно: сначала человек получает ответ
 * на свой вопрос, и только потом ему предлагают разобрать его задачу.
 *
 * Оценка и комментарии идут сразу за текстом: и то и другое — отклик
 * на прочитанное, и спрашивать о нём надо, пока статья ещё в голове.
 * Раньше между текстом и этими блоками стоял список похожих статей,
 * и дочитавший уходил по ссылке, не доходя ни до звёзд, ни до формы
 * комментария.
 *
 * Похожие статьи — следующий шаг для тех, кому эта тема закрыта.
 * Поэтому они и стоят последними перед заявкой: это переход дальше
 * по сайту, а не часть разговора о самой статье.
 *
 * @var App\Core\View $view
 * @var array $article
 * @var array $rating
 * @var array $comments
 * @var array|null $replyTo
 * @var array $related
 * @var array $texts
 * @var array $seo
 * @var array $author Имя, должность и портрет автора
 * @var array $faq    Вопросы и ответы этой статьи
 * @var array $state  Результат отправки комментария
 * @var array $form   Результат отправки заявки
 */
?>
<?php $view->partial('sections/article-head', [
    'article' => $article,
    'author'  => $author,
    'crumbs'  => $seo['breadcrumbs'],
]); ?>

<?php $view->partial('sections/article-body', [
    'article' => $article,
    'texts'   => $texts,
    'toc'     => $toc,
]); ?>

<?php // Вопросы идут сразу за статьёй: они её продолжают. У статьи без
      // вопросов блока нет вовсе. ?>
<?php if ($faq !== []): ?>
    <?php $view->partial('sections/article-faq', ['faq' => $faq, 'texts' => $texts]); ?>
<?php endif; ?>

<?php $view->partial('sections/article-rating', [
    'article' => $article,
    'rating'  => $rating,
    'texts'   => $texts,
]); ?>

<?php $view->partial('sections/article-comments', [
    'article'  => $article,
    'comments' => $comments,
    'replyTo'  => $replyTo,
    'texts'    => $texts,
    'state'    => $state,
]); ?>

<?php $view->partial('sections/article-related', ['related' => $related, 'texts' => $texts]); ?>

<?php // Тексты формы приходят готовыми: в них уже названа тема статьи. ?>
<?php $view->partial('sections/contact', ['form' => $leadForm, 'state' => $form]); ?>
