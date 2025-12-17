<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Request Declined</title>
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
            background-color: #b91c1c;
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
        .declined-badge {
            background-color: #fee2e2;
            color: #b91c1c;
            padding: 10px 20px;
            border-radius: 5px;
            display: inline-block;
            font-weight: bold;
            margin: 20px 0;
        }
        .info-box {
            background-color: #fef2f2;
            border-left: 4px solid #b91c1c;
            padding: 15px;
            margin: 20px 0;
        }
        .action-box {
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
            <p>Dear {{ $residentName }},</p>
            
            <p>We regret to inform you that your document request has been declined.</p>
            
            <div class="declined-badge">
                ✗ Request Declined
            </div>
            
            <div class="info-box">
                <strong>Document:</strong> {{ $documentName }}<br>
                <strong>Request Date:</strong> {{ $requestDate }}
            </div>
            
            <p><strong>Your request for {{ $documentName }} has been declined.</strong></p>
            
            <div class="action-box">
                <strong>What can you do?</strong>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Review the requirements for this document</li>
                    <li>Ensure all necessary documents and information are complete</li>
                    <li>Submit a new request through the barangay portal</li>
                </ul>
            </div>
            
            <p>If you have any questions about why your request was declined or need clarification on the requirements, please contact the barangay office directly.</p>
            
            <p>You can request again at any time through the barangay portal.</p>
            
            <p>Best regards,<br>
            Barangay Office</p>
        </div>
        <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
        </div>
    </div>
</body>
</html>

