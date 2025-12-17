<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Request Completed</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .container {
            background-color: #f9f9f9;
            border-radius: 8px;
            padding: 30px;
            margin: 20px 0;
        }
        .header {
            background-color: #047857;
            color: white;
            padding: 20px;
            border-radius: 8px 8px 0 0;
            text-align: center;
        }
        .content {
            background-color: white;
            padding: 30px;
            border-radius: 0 0 8px 8px;
        }
        .success-badge {
            background-color: #d1fae5;
            color: #047857;
            padding: 10px 20px;
            border-radius: 5px;
            display: inline-block;
            font-weight: bold;
            margin: 20px 0;
        }
        .info-box {
            background-color: #f0f9ff;
            border-left: 4px solid #0ea5e9;
            padding: 15px;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            color: #666;
            font-size: 12px;
            margin-top: 30px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Barangay Document Request</h1>
        </div>
        <div class="content">
            <p>Dear <?php echo e($residentName); ?>,</p>
            
            <p>We are pleased to inform you that your document request has been completed.</p>
            
            <div class="success-badge">
                ✓ Request Completed
            </div>
            
            <div class="info-box">
                <strong>Document:</strong> <?php echo e($documentName); ?><br>
                <strong>Request Date:</strong> <?php echo e($requestDate); ?>

            </div>
            
            <p><strong>Your <?php echo e($documentName); ?> is ready for claiming at the barangay office.</strong></p>
            
            <p>Please visit the barangay office during office hours to claim your document. Don't forget to bring a valid ID for verification.</p>
            
            <p>If you have any questions, please feel free to contact the barangay office.</p>
            
            <p>Thank you for your patience!</p>
            
            <p>Best regards,<br>
            Barangay Office</p>
        </div>
        <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
        </div>
    </div>
</body>
</html>

<?php /**PATH C:\xampp\htdocs\barangay_mini_capstone_v5\barangay_mini_capstone_v2\Barangay Document and Cert Request\backend\resources\views/emails/request-done.blade.php ENDPATH**/ ?>