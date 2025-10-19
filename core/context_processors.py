def notifications_processor(request):
    """
    Context processor to add user notifications to the global template context.
    """
    if request.user.is_authenticated:
        # Limit to recent 10 notifications for performance
        notifications = request.user.notifications.order_by("-id")[:10]
        return {"notifications": notifications}
    return {}
