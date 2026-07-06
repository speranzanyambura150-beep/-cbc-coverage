from django.db import transaction
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from .models import LessonRecord
from .services import recompute_for_lesson


@receiver(post_save, sender=LessonRecord)
def lesson_saved(sender, instance, **kwargs):
    recompute_for_lesson(instance)


@receiver(post_delete, sender=LessonRecord)
def lesson_deleted(sender, instance, **kwargs):
    # Defer until the delete (and any parent cascade) has committed, so the
    # recompute's existence guards skip stats for deleted streams/terms
    # instead of resurrecting a CoverageStat that violates a foreign key.
    transaction.on_commit(lambda: recompute_for_lesson(instance))
