import * as React from 'react';
import { Html, Head, Body, Container, Text, Section, Hr, Button } from '@react-email/components';
import { main, container, box, hr, paragraph, heading, button } from './styles';

interface BaseEmailProps {
  userName: string;
}

// 1. Waitlist Joined
export const WaitlistJoinedEmail = ({ userName }: BaseEmailProps) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Section style={box}>
          <Text style={heading}>You&apos;re on the list, {userName}!</Text>
          <Text style={paragraph}>
            Thank you for joining our waitlist. We are thrilled to have you! We are currently reviewing applications and will notify you as soon as your access is approved.
          </Text>
          <Hr style={hr} />
          <Text style={{ ...paragraph, fontSize: '14px', color: '#8898aa' }}>
            If you have any questions, reply to this email.
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

// 2. Access Approved
export const AccessApprovedEmail = ({ userName, loginUrl }: BaseEmailProps & { loginUrl: string }) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Section style={box}>
          <Text style={heading}>Welcome aboard, {userName}!</Text>
          <Text style={paragraph}>
            Great news! Your waitlist application has been approved. You now have full access to the platform.
          </Text>
          <Button style={button} href={loginUrl}>
            Log In to Your Account
          </Button>
          <Hr style={hr} />
          <Text style={{ ...paragraph, fontSize: '14px', color: '#8898aa' }}>
            If the button doesn&apos;t work, copy and paste this link into your browser: {loginUrl}
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

// 3. Access Rejected
export const AccessRejectedEmail = ({ userName }: BaseEmailProps) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Section style={box}>
          <Text style={heading}>Update on your application, {userName}</Text>
          <Text style={paragraph}>
            Thank you for your interest and for taking the time to apply. After careful review, we are unable to grant you access at this time.
          </Text>
          <Text style={paragraph}>
            We appreciate your support and wish you the best.
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

// 4. Access Revoked/Suspended
export const AccessSuspendedEmail = ({ userName }: BaseEmailProps) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Section style={box}>
          <Text style={heading}>Account Suspension Notice</Text>
          <Text style={paragraph}>
            Hi {userName},
          </Text>
          <Text style={paragraph}>
            We are writing to inform you that your access to the platform has been temporarily suspended by an administrator.
          </Text>
          <Text style={paragraph}>
            If you believe this is a mistake or would like to appeal this decision, please reply to this email to contact support.
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

// 5. Access Granted (Re-instated)
export const AccessRestoredEmail = ({ userName, loginUrl }: BaseEmailProps & { loginUrl: string }) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Section style={box}>
          <Text style={heading}>Your access is restored, {userName}!</Text>
          <Text style={paragraph}>
            Good news! The suspension on your account has been lifted, and your access has been fully restored.
          </Text>
          <Button style={button} href={loginUrl}>
            Log In Now
          </Button>
        </Section>
      </Container>
    </Body>
  </Html>
);
