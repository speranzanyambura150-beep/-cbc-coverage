from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from accounts.auth_views import ThrottledLoginView, logout, change_password, reset_teacher_password
from accounts.views import UserViewSet
from curriculum.views import (
    GradeViewSet, LearningAreaViewSet, StrandViewSet,
    SubStrandViewSet, LearningOutcomeViewSet,
)
from coverage.views import (
    SchoolViewSet, TermViewSet, TermBreakViewSet, StreamViewSet,
    TeacherAssignmentViewSet, SchemeViewSet, SchemeItemViewSet, LessonRecordViewSet,
    TermRecordSignOffViewSet, CoverageStatViewSet, AlertViewSet, overview, teacher_dashboard,
)
from coverage import reports
from coverage import exports
router = DefaultRouter()
router.register("users", UserViewSet)
router.register("grades", GradeViewSet)
router.register("learning-areas", LearningAreaViewSet)
router.register("strands", StrandViewSet, basename="strand")
router.register("sub-strands", SubStrandViewSet, basename="substrand")
router.register("outcomes", LearningOutcomeViewSet, basename="outcome")
router.register("schools", SchoolViewSet)
router.register("terms", TermViewSet)
router.register("term-breaks", TermBreakViewSet)
router.register("streams", StreamViewSet)
router.register("assignments", TeacherAssignmentViewSet, basename="assignment")
router.register("schemes", SchemeViewSet, basename="scheme")
router.register("scheme-items", SchemeItemViewSet, basename="schemeitem")
router.register("lessons", LessonRecordViewSet, basename="lesson")
router.register("term-signoffs", TermRecordSignOffViewSet, basename="termsignoff")
router.register("coverage-stats", CoverageStatViewSet, basename="coveragestat")
router.register("alerts", AlertViewSet)
urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/login/", ThrottledLoginView.as_view()),
    path("api/auth/refresh/", TokenRefreshView.as_view()),
    path("api/auth/logout/", logout),
    path("api/auth/change-password/", change_password),
    path("api/users/<int:user_id>/reset-password/", reset_teacher_password),
    path("api/overview/", overview),
    path("api/teacher/dashboard/", teacher_dashboard),
    path("api/reports/grade-comparison/", reports.grade_comparison),
    path("api/reports/by-learning-area/", reports.by_learning_area),
    path("api/reports/coverage-matrix/", reports.coverage_matrix),
    path("api/reports/strands/", reports.strand_drilldown),
    path("api/reports/learning-outcomes/", reports.learning_outcomes),
    path("api/reports/teacher-activity/", reports.teacher_activity),
    path("api/reports/term-trend/", reports.term_trend),
    path("api/reports/needs-attention/", reports.needs_attention),
    path("api/reports/scheme-progress/", reports.scheme_progress),
    path("api/reports/scheme-status/", reports.scheme_status),
    path("api/reports/records-of-work/", reports.records_of_work),
    path("api/reports/export/excel/", exports.export_excel),
    path("api/reports/export/pdf/", exports.export_pdf),
    path("api/reports/export/records-pdf/", exports.export_records_pdf),
    path("api/schemes/<int:scheme_id>/export-pdf/", exports.export_scheme_pdf),
    path("api/", include(router.urls)),
]