from django.db import transaction
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from .models import Strand, SubStrand


def _recompute_area(grade_id, area_id):
    from coverage.services import recompute_area
    recompute_area(grade_id, area_id)


@receiver(post_save, sender=SubStrand)
def sub_strand_saved(sender, instance, **kwargs):
    st = Strand.objects.filter(id=instance.strand_id).first()
    if st:
        _recompute_area(st.grade_id, st.learning_area_id)


@receiver(post_delete, sender=SubStrand)
def sub_strand_deleted(sender, instance, **kwargs):
    st = Strand.objects.filter(id=instance.strand_id).first()
    if not st:
        return
    grade_id, area_id = st.grade_id, st.learning_area_id
    transaction.on_commit(lambda: _recompute_area(grade_id, area_id))
