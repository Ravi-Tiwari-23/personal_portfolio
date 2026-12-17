from ipaddress import ip_address
import re
from urllib.parse import urlsplit

from flask_wtf import FlaskForm
from wtforms import HiddenField, SelectField, StringField, TextAreaField
from wtforms.validators import DataRequired, Email, Length, Optional, ValidationError

from app.project_urls import safe_project_url
from app.website_services import PROJECT_TYPES, TIMELINES


DNS_LABEL = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", re.IGNORECASE | re.ASCII)


class ContactForm(FlaskForm):
    name = StringField("Name", validators=[DataRequired(), Length(max=120)])
    email = StringField("Email", validators=[DataRequired(), Email(), Length(max=255)])
    subject = StringField("Subject", validators=[DataRequired(), Length(max=200)])
    message = TextAreaField("Message", validators=[DataRequired(), Length(min=10, max=5000)])
    website = HiddenField("Website")


def valid_website_host(host):
    if "%" in host:
        return False
    try:
        ip_address(host)
        return True
    except ValueError:
        pass

    try:
        hostname = host.encode("idna").decode("ascii").removesuffix(".")
    except UnicodeError:
        return False
    labels = hostname.split(".")
    return (
        len(hostname) <= 253
        and len(labels) > 1
        and not labels[-1].isdecimal()
        and all(DNS_LABEL.fullmatch(label) for label in labels)
    )


def http_website(_form, field):
    value = field.data.strip()
    error = "Enter a full website address with a valid host, beginning with https:// or http://."
    if not value.lower().startswith(("https://", "http://")) or not safe_project_url(value):
        raise ValidationError(error)
    parsed = urlsplit(value)
    if parsed.netloc.endswith(":") or (
        parsed.netloc.startswith("[") and not re.fullmatch(r"\[[^\]]+\](?::[0-9]+)?", parsed.netloc)
    ):
        raise ValidationError(error)
    if not valid_website_host(parsed.hostname):
        raise ValidationError(error)


class WebsiteInquiryForm(ContactForm):
    name = StringField("Full name", validators=[DataRequired(), Length(max=120)])
    email = StringField("Email address", validators=[DataRequired(), Email(), Length(max=255)])
    subject = None
    project_type = SelectField("Project type", choices=[("", "Choose a project type"), *PROJECT_TYPES.items()], validators=[DataRequired()])
    business = StringField("Business or organization (optional)", validators=[Optional(), Length(max=160)])
    existing_url = StringField("Existing website URL (optional)", validators=[Optional(), Length(max=500), http_website])
    budget = StringField("Estimated budget (optional)", validators=[Optional(), Length(max=80)])
    timeline = SelectField("Preferred timeline (optional)", choices=[("", "Choose a preference"), *TIMELINES.items()])
    message = TextAreaField("Project requirements", validators=[DataRequired(), Length(min=10, max=5000)])

