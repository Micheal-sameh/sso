<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Application Language Lines
    |--------------------------------------------------------------------------
    |
    | The following language lines are used throughout the application for
    | user-facing messages that originate on the backend: exception messages,
    | flash messages, and API response messages.
    |
    */

    // Auth / credentials
    'invalid_credentials' => 'بيانات الدخول غير صحيحة.',
    'passkey_removed_for_user' => 'تمت إزالة مفتاح المرور الخاص بـ :name.',
    'passkey_rejected' => 'تعذّر التحقق من مفتاح المرور هذا. حاول مرة أخرى، أو استخدم طريقة أخرى لتسجيل الدخول.',
    'confirm_password_to_add_passkey' => 'أكّد كلمة المرور لإضافة مفتاح مرور.',
    'login_unlocked' => 'تمت إعادة تعيين محاولات الدخول لـ :name. يمكنه المحاولة الآن.',
    'verification_email_sent' => 'تم إرسال رسالة تأكيد البريد الإلكتروني إلى :name.',
    'verification_email_not_needed' => 'لا يوجد بريد إلكتروني لهذا المستخدم، أو أنه مؤكد بالفعل.',
    'email_verified' => 'شكراً لك، تم تأكيد بريدك الإلكتروني.',
    'email_verification_invalid' => 'رابط التأكيد غير صالح أو منتهي الصلاحية. اطلب من المسؤول إرسال رابط جديد.',
    'login_locked' => 'محاولات فاشلة كثيرة. يرجى المحاولة مرة أخرى بعد :seconds ثانية.',
    'account_inactive' => 'الحساب غير مفعّل.',
    'session_ended' => 'انتهت جلستك. يرجى تسجيل الدخول مرة أخرى.',
    'request_rejected' => 'تعذّرت معالجة الطلب. أعد تحميل الصفحة وحاول مرة أخرى.',
    'dashboard_access_denied' => 'حسابك لا يملك صلاحية الوصول إلى هذه اللوحة.',
    'invalid_or_expired_verification_session' => 'جلسة التحقق غير صالحة أو منتهية الصلاحية.',
    'logged_out' => 'تم تسجيل الخروج.',
    'logged_out_flash' => 'لقد قمت بتسجيل الخروج.',
    'welcome_back' => 'مرحبًا بعودتك، :name!',

    // MFA
    'invalid_mfa_code' => 'رمز التحقق غير صحيح.',
    'mfa_not_enabled' => 'التحقق بخطوتين غير مفعّل لهذا الحساب.',
    'mfa_setup_session_expired' => 'انتهت صلاحية جلسة الإعداد هذه. يرجى بدء إعداد التحقق بخطوتين من جديد.',
    'mfa_already_enabled' => 'التحقق بخطوتين مفعّل بالفعل. قم بتعطيله باستخدام رمز حالي قبل إعداده من جديد.',
    'mfa_enabled' => 'تم تفعيل التحقق بخطوتين بنجاح.',
    'mfa_disabled' => 'تم إلغاء تفعيل التحقق بخطوتين.',
    'mfa_verified' => 'تم التحقق بنجاح.',
    'mfa_email_code_sent' => 'تم إرسال رمز جديد إلى بريدك الإلكتروني.',
    'mfa_email_code_wait' => 'تم إرسال رمز للتو. انتظر :seconds ثانية قبل طلب رمز آخر.',
    'mfa_method_set' => 'تم تحديث طريقة التحقق عند تسجيل الدخول لـ :name.',
    'mfa_email_needs_verified_email' => 'يجب أن يكون للمستخدم :name بريد إلكتروني موثّق قبل استخدام رموز البريد.',
    'mfa_reset_for_user' => 'تمت إعادة تعيين التحقق بخطوتين لـ :name. سيحتاجون إلى إعداده مرة أخرى.',

    // Password
    'password_updated' => 'تم تحديث كلمة المرور.',
    'password_reset_success' => 'تمت إعادة تعيين كلمة المرور الخاصة بك. يرجى تسجيل الدخول.',
    'password_reset_email_sent' => 'تم إرسال بريد إعادة تعيين كلمة المرور.',
    'password_reset_if_exists' => 'إذا كان هناك حساب بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور.',
    'reset_link_invalid' => 'انتهت صلاحية رابط إعادة التعيين هذا أو تم استخدامه بالفعل. اطلب من المسؤول رابطًا جديدًا.',

    // Users / roles
    'user_not_found' => 'لم يتم العثور على مستخدم مطابق.',
    'cannot_change_own_admin_access' => 'لا يمكنك تغيير صلاحيات الإدارة الخاصة بك.',
    'cannot_change_own_role' => 'لا يمكنك تغيير دورك الخاص.',
    'cannot_change_own_stage' => 'لا يمكنك تغيير مرحلتك الخاصة. اطلب ذلك من المدير العام.',
    'unauthorized_account_action' => 'يمكن فقط للمشرف العام تنفيذ هذا الإجراء على حساب مشرف أو مشرف عام.',
    'unauthorized_role_change' => 'يمكن فقط للمشرف العام تعيين أو تغيير دوري المشرف والمشرف العام.',
    'user_created' => 'تم إنشاء المستخدم بنجاح.',
    'user_updated' => 'تم تحديث المستخدم بنجاح.',
    'user_status_updated' => 'تم تحديث حالة المستخدم.',
    'users_bulk_status_updated' => '{0} لم يتم تغيير أي حساب.|{1} تم تحديث حساب واحد.|[2,*] تم تحديث :count حسابات.',
    'user_data_update_requirement_updated' => 'تم تحديث متطلب تحديث بيانات المستخدم.',
    'admin_access_updated' => 'تم تحديث صلاحيات الإدارة.',
    'access_granted' => 'تم منح الوصول.',
    'access_revoked' => 'تم إلغاء الوصول.',
    'added_to_group' => 'تمت الإضافة إلى المجموعة.',
    'removed_from_group' => 'تمت الإزالة من المجموعة.',
    'avatar_removed' => 'تم حذف صورة الملف الشخصي.',

    // OAuth clients / apps
    'invalid_client_credentials' => 'بيانات اعتماد العميل غير صحيحة.',
    'sync_client_not_allowed' => 'هذا العميل غير مسموح له بمزامنة المستخدمين.',
    'sync_privileged_user' => 'لا يمكن تعديل هذا المستخدم عبر واجهة المزامنة.',
    'oauth_authorization_expired' => 'انتهت صلاحية طلب التفويض هذا أو تم استخدامه بالفعل. يرجى محاولة تسجيل الدخول مرة أخرى من التطبيق.',
    'client_registered' => 'تم تسجيل العميل بنجاح.',
    'client_registered_with_secret' => 'تم تسجيل العميل. انسخ المفتاح السري الآن — لن يتم عرضه مرة أخرى.',
    'client_updated' => 'تم تحديث العميل بنجاح.',
    'client_revoked' => 'تم إلغاء العميل.',
    'app_access_revoked' => 'تم إلغاء وصول التطبيق.',
    'token_revoked' => 'تم إلغاء الرمز.',

    // Stages
    'stage_in_use' => 'لا يزال هناك مستخدمون مرتبطون بهذه المرحلة، ولا يمكن حذفها.',
    'stage_created' => 'تم إنشاء المرحلة بنجاح.',
    'stage_updated' => 'تم تحديث المرحلة بنجاح.',
    'stage_deleted' => 'تم حذف المرحلة.',

    // Birthday templates
    'birthday_template_created' => 'تم إنشاء قالب عيد الميلاد بنجاح.',
    'birthday_template_updated' => 'تم تحديث قالب عيد الميلاد بنجاح.',
    'birthday_template_deleted' => 'تم حذف قالب عيد الميلاد.',

    // Groups
    'group_created' => 'تم إنشاء المجموعة بنجاح.',
    'group_updated' => 'تم تحديث المجموعة بنجاح.',
    'group_deleted' => 'تم حذف المجموعة.',

    // Services
    'service_created' => 'تم إنشاء الخدمة بنجاح.',
    'service_updated' => 'تم تحديث الخدمة بنجاح.',
    'service_deleted' => 'تم حذف الخدمة.',
    'service_role_set' => 'تم حفظ الدور.',
    'removed_from_service' => 'تمت الإزالة من الخدمة.',

    // Families
    'family_created' => 'تم إنشاء العائلة. أضف الأعضاء أدناه.',
    'family_deleted' => 'تم حذف العائلة.',
    'family_member_added' => 'تمت إضافة فرد العائلة.',
    'family_member_removed' => 'تمت إزالة فرد العائلة.',
    'family_require_data_update_all' => 'تم تحديد :count مستخدم عبر جميع العائلات لطلب تحديث البيانات.',
    'family_require_data_update_one' => 'تم تحديد :count فرد من هذه العائلة لطلب تحديث البيانات.',
    'family_role_taken' => 'هذه العائلة لديها بالفعل شخص مسند لهذا الدور.',
    'family_no_members' => 'عائلة بلا أفراد',

    // CMC posts
    'post_being_published' => 'جارٍ نشر المنشور.',
    'post_being_updated' => 'جارٍ تحديث المنشور.',
    'post_deleted' => 'تم حذف المنشور.',

    // YouTube videos
    'videos_synced' => 'تمت مزامنة :count فيديو من القناة.',

    // Notifications
    'notification_being_sent' => 'جارٍ إرسال الإشعار.',
    'notification_deleted' => 'تم حذف الإشعار.',
    'notification_marked_read' => 'تم تعليم الإشعار كمقروء.',
    'all_notifications_marked_read' => 'تم تعليم جميع الإشعارات كمقروءة.',
    'notifications_marked_read' => 'تم تعليم الإشعارات كمقروءة.',

    // Spiritual notes
    'spiritual_note_saved' => 'تم الحفظ.',

    // Infrastructure
    'database_error' => 'يتعذر علينا إتمام طلبك في الوقت الحالي. يرجى المحاولة مرة أخرى بعد بضع دقائق.',

];
