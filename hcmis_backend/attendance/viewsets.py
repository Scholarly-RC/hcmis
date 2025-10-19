from rest_framework import viewsets
from rest_framework.filters import SearchFilter

from .models import Shift, ShiftAssignment
from .serializers import ShiftAssignmentSerializer, ShiftSerializer


class ShiftViewSet(viewsets.ModelViewSet):
    queryset = Shift.objects.all()
    serializer_class = ShiftSerializer
    filter_backends = [SearchFilter]
    search_fields = ["description", "start_time", "end_time"]


class ShiftAssignmentViewSet(viewsets.ModelViewSet):
    queryset = ShiftAssignment.objects.all()
    serializer_class = ShiftAssignmentSerializer
    filter_backends = [SearchFilter]
    search_fields = ["user__username", "shift__description", "date"]
